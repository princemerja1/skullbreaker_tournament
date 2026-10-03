# 08 — Scoring & Ranking System
## Agent 8: Scoring & Ranking Architect

---

## 1. Scoring Model

### 1A. Point System (EXISTING — KEEP)

Stored per-tournament in `tournaments.point_system` (JSONB):

```json
{
  "placement": { "1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4, "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1 },
  "kill_points": 1
}
```

**Score formula per match per team:**
```
match_score = placement_points[placement] + (kills × kill_points) - penalty_points
```

**Stored in `match_results`:**
- `placement`: Integer (1-16 or 1-12)
- `kills`: Integer (team total kills)
- `points`: Integer (placement_points + kill_points — pre-calculated on save)
- `penalty_points`: Integer (admin-applied deductions)
- `penalty_reason`: Text
- `score`: Integer (legacy; should equal `points - penalty_points`)

### 1B. Stage-Level Point System Override (NEW)

`tournament_stages.point_system` can override the tournament default for a specific stage.

**Resolution order:**
1. If `stage.point_system` is not null → use stage's point system
2. Else → use `tournament.point_system`

**Use case:** Finals may use a different placement table than qualifiers.

---

## 2. Score Aggregation Engine

### 2A. Algorithm (Idempotent Full Recalculation)

```
INPUT:  stage_group_id
OUTPUT: Updated stage_group_teams rows

FOR EACH team in stage_group_teams WHERE stage_group_id = input AND is_bye = false:
  
  completed_matches = SELECT id FROM tournament_matches
                      WHERE stage_group_id = input AND status = 'completed'
  
  team_results = SELECT points, kills, placement FROM match_results
                 WHERE match_id IN completed_matches AND team_id = team.id
  
  total_points    = SUM(team_results.points)
  total_kills     = SUM(team_results.kills)
  wwcd_count      = COUNT(team_results WHERE placement = 1)
  best_match_score = MAX(team_results.points)
  matches_played   = COUNT(team_results)
  
  UPDATE stage_group_teams SET
    total_points, total_kills, wwcd_count, best_match_score, matches_played
  WHERE id = team.sgt_id
```

### 2B. Idempotency Guarantee

- **Method:** Full recalculation from source `match_results`, not incremental addition
- **Implication:** Calling `aggregateGroupScores(groupId)` any number of times produces the same result
- **Protects against:** Double-counting, partial saves, score edits not reflected

### 2C. Trigger Points

Score aggregation is called:
1. After `saveMatchScores()` — if match has a `stage_group_id`
2. After `deleteMatchScores()` — if match has a `stage_group_id`
3. Before `determineQualification()` — to ensure fresh data
4. On demand via admin "Recalculate Standings" button

---

## 3. Tie-Breaking Cascade

### Levels (deterministic, non-configurable)

| Level | Criterion | Direction | Column |
|-------|-----------|-----------|--------|
| 0 | Disqualification status | DQ'd teams always last | `tournament_teams.is_disqualified` |
| 1 | Total Points | DESC (higher is better) | `stage_group_teams.total_points` |
| 2 | Total Kills | DESC | `stage_group_teams.total_kills` |
| 3 | WWCD Count (Chicken Dinners / Booyahs) | DESC | `stage_group_teams.wwcd_count` |
| 4 | Best Single Match Score | DESC | `stage_group_teams.best_match_score` |
| 5 | **Unresolvable** | Flag for admin | System flags tied teams |

### Implementation

```typescript
function compareTeams(a: TeamStanding, b: TeamStanding): number {
  // Level 0: DQ status
  if (a.is_disqualified && !b.is_disqualified) return 1;
  if (!a.is_disqualified && b.is_disqualified) return -1;

  // Level 1: Total Points
  if (a.total_points !== b.total_points) return b.total_points - a.total_points;

  // Level 2: Total Kills  
  if (a.total_kills !== b.total_kills) return b.total_kills - a.total_kills;

  // Level 3: WWCD Count
  if (a.wwcd_count !== b.wwcd_count) return b.wwcd_count - a.wwcd_count;

  // Level 4: Best Match Score
  if (a.best_match_score !== b.best_match_score) return b.best_match_score - a.best_match_score;

  // Level 5: Unresolvable — return 0 (system detects and flags)
  return 0;
}
```

### Unresolvable Tie Handling

When two teams at the cutoff boundary (rank N and N+1 where N = qualify_count) are tied after all 4 levels:

1. System flags the tie in `qualification_snapshots.tiebreaker_flags`
2. UI shows amber warning: "Tie at cutoff. Admin decision required."
3. Admin options:
   - **Expand cutoff:** Qualify both tied teams (increases total qualifying)
   - **Manual pick:** Admin selects which team advances (logged in audit)
   - **Tiebreaker match:** Schedule an additional match between tied teams (external to system)
   - **Coin flip:** Record random selection (logged in audit with metadata)

---

## 4. Qualification Determination

### Algorithm

```
INPUT:  stage_group_id, qualify_count
OUTPUT: Each team marked as is_qualified = true/false with qualification_rank

1. Run aggregateGroupScores(stage_group_id)  // Fresh data
2. Fetch all non-bye teams from stage_group_teams
3. Sort using tie-breaking cascade
4. Assign qualification_rank = 1, 2, 3, ...
5. For rank <= qualify_count AND is_disqualified = false:
     → is_qualified = true
6. For rank > qualify_count OR is_disqualified = true:
     → is_qualified = false
7. Detect ties at cutoff boundary
8. Save qualification_snapshot with full standings
9. Return result with any tiebreaker flags
```

### Qualification Threshold Modes

| Mode | Logic | Use Case |
|------|-------|----------|
| **Top N per group** | `qualify_count = N` on stage | Standard: "Top 4 from each group advance" |
| **No cutoff (final)** | `qualify_count = NULL` | Final stage: everyone plays, no advancement needed |
| **Points threshold** | Future extension: qualify if total_points >= X | Not implemented yet; can be added later |

---

## 5. Points Carry-Forward

### When `points_carry_forward = true` on the completed stage:

```
Promoted team enters next stage with:
  total_points = total_points from current stage
  total_kills  = total_kills from current stage
  wwcd_count   = wwcd_count from current stage
  best_match_score = 0 (resets — only tracks within-stage best)
  matches_played   = 0 (resets — only tracks within-stage matches)
```

### When `points_carry_forward = false` (default):

```
Promoted team enters next stage with:
  total_points     = 0
  total_kills      = 0
  wwcd_count       = 0
  best_match_score = 0
  matches_played   = 0
```

---

## 6. Score Recalculation & Admin Adjustments

### Manual Admin Adjustments

| Adjustment | Method | Effect |
|-----------|--------|--------|
| Penalty points | Set `penalty_points` and `penalty_reason` on `match_results` | Reduces team's match score; reflected in aggregation |
| Score override | Edit `kills` and `placement` on `match_results` | Changes source data; re-aggregation reflects new totals |
| Qualification override | Set `is_qualified = true/false` manually | Overrides algorithmic result; logged in audit |
| Wildcard grant | Set `is_wildcard = true, is_qualified = true` | Team qualifies regardless of rank; logged in audit |

### Recalculation Guarantees

1. **After any match_result edit:** Re-run `aggregateGroupScores` for the affected group
2. **After penalty change:** Same as above (penalty is part of the `points` column in match_results)
3. **After disqualification:** Re-run aggregation → DQ'd team drops to bottom → may shift cutoff
4. **After qualify_count change:** Re-run `determineQualification` with new count

---

## 7. Leaderboard Computation

### Group Leaderboard (per stage_group)

```sql
SELECT 
  sgt.team_id,
  tt.team_name,
  tt.logo_url,
  sgt.total_points,
  sgt.total_kills,
  sgt.wwcd_count,
  sgt.best_match_score,
  sgt.matches_played,
  sgt.is_qualified,
  sgt.qualification_rank,
  sgt.is_wildcard,
  tt.is_disqualified
FROM stage_group_teams sgt
JOIN tournament_teams tt ON sgt.team_id = tt.id
WHERE sgt.stage_group_id = $groupId AND sgt.is_bye = false
ORDER BY 
  tt.is_disqualified ASC,
  sgt.total_points DESC,
  sgt.total_kills DESC,
  sgt.wwcd_count DESC,
  sgt.best_match_score DESC
```

### Overall Tournament Leaderboard (across all groups in a stage)

Same query but `JOIN stage_groups sg ON sgt.stage_group_id = sg.id WHERE sg.stage_id = $stageId`

Ranking is computed across all groups, not per-group (for display purposes only — qualification is always per-group).

---

## 8. Scoring System Properties

| Property | Value |
|----------|-------|
| **Deterministic** | Same inputs always produce same rankings |
| **Auditable** | Every score and qualification decision has a paper trail |
| **Reproducible** | Qualification snapshots capture full state at decision time |
| **Idempotent** | Aggregation can be re-run safely any number of times |
| **Non-configurable tiebreakers** | Prevents manipulation by making rules universal |
| **Admin override capable** | Manual intervention possible with full audit trail |
