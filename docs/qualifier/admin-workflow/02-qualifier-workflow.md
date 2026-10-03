# 02 — Qualifier Workflow Architecture
## Agent 2: Product / Workflow Architect

---

## 1. Complete Qualifier Lifecycle

```
TOURNAMENT CREATED
  │
  ▼
REGISTRATION OPEN ──── Teams register + pay ──── Payment verified
  │
  ▼
STAGES DEFINED ──── Admin creates stages (manual or auto-pipeline)
  │                 Templates: Quick Match, Open Qualifier (S/M/L), League
  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    PER-STAGE LIFECYCLE (repeats)                    │
│                                                                     │
│  PENDING ─→ GROUP_DRAW ─→ ONGOING ─→ COMPLETED                    │
│     │           │             │            │                        │
│     │     Admin reviews   Matches are   Qualification              │
│     │     group preview   created &     determined                  │
│     │     & confirms      scored        → Teams promoted            │
│     │                                   → Next stage begins         │
└─────────────────────────────────────────────────────────────────────┘
  │
  ▼
FINAL STAGE COMPLETED ──── Winner determined ──── Tournament COMPLETED
```

---

## 2. State Machines

### 2A. Tournament Status State Machine

```
          ┌─────────┐
          │ UPCOMING │
          └─────┬───┘
                │ admin opens registration
                ▼
        ┌──────────────┐
        │ REGISTRATION │
        └──────┬───────┘
               │ admin starts tournament
               ▼
          ┌─────────┐
          │ ONGOING  │
          └─────┬───┘
                │ all stages completed
                ▼
         ┌───────────┐
         │ COMPLETED  │
         └───────────┘
```

**Allowed transitions:**
- `upcoming` → `registration`
- `registration` → `ongoing`
- `ongoing` → `completed`
- `completed` → `ongoing` (admin reopens — with audit log)

**Forbidden transitions:**
- `upcoming` → `ongoing` (must pass through registration)
- `completed` → `registration`

---

### 2B. Stage Status State Machine

```
         ┌─────────┐
         │ PENDING  │
         └────┬────┘
              │ admin triggers group draw
              ▼
       ┌─────────────┐
       │ GROUP_DRAW   │ ← Admin can review, redo, or approve
       └──────┬──────┘
              │ admin confirms draw / starts matches
              ▼
         ┌─────────┐
         │ ONGOING  │ ← Matches created, scores entered
         └────┬────┘
              │ admin completes stage (auto-qualify + promote)
              ▼
       ┌───────────┐
       │ COMPLETED  │ ← Immutable (scores locked, qualification final)
       └───────────┘
```

**Transition triggers:**
| From | To | Trigger | Side Effects |
|------|----|---------|--------------|
| `pending` | `group_draw` | `generateStageGroups()` | Groups created, teams assigned |
| `group_draw` | `group_draw` | `regenerateStageGroups()` | Groups re-shuffled (redo) |
| `group_draw` | `ongoing` | Admin confirms draw | Status updated, notifications sent |
| `ongoing` | `completed` | `completeStage()` | Auto-qualify, promote to next stage, lock scores |
| `completed` | `ongoing` | Admin reopen (with audit) | Unlock scores, reset qualifications (requires confirmation) |

**Guard conditions:**
- `pending → group_draw`: Must have ≥ 1 eligible team
- `group_draw → ongoing`: Must have ≥ 1 group with ≥ 1 team
- `ongoing → completed`: Must have ≥ 1 match with results in this stage
- `completed → ongoing`: Requires superadmin role + explicit confirmation + audit log entry

---

### 2C. Team Qualification State Machine (per stage_group_team)

```
       ┌──────────────┐
       │  UNRANKED     │ ← Initial state after group draw
       │ is_qualified  │
       │    = null     │
       └──────┬───────┘
              │ matches scored, rankings computed
              ▼
    ┌─────────────────────────────────────────┐
    │         RANKED (position known)          │
    │  qualification_rank = N                  │
    │  is_qualified = null (pending decision)  │
    └─────────────┬───────────────────────────┘
                  │ stage completed → auto-qualify
                  ▼
     ┌──────────────┐         ┌────────────────┐
     │  QUALIFIED    │         │ NOT_QUALIFIED   │
     │  is_qualified │         │ is_qualified    │
     │    = true     │         │   = false       │
     └──────┬───────┘         └────────────────┘
            │
            ▼
   ┌──────────────────┐
   │ PROMOTED          │ ← Exists in next stage's stage_group_teams
   │ (new stage entry) │
   └──────────────────┘
```

**Special states:**
- `is_wildcard = true`: Admin manually advanced this team regardless of ranking
- `is_bye = true`: Placeholder slot (no actual team)
- `is_disqualified = true` (on tournament_teams): Team removed from all qualification

---

## 3. Detailed Workflow Steps

### Step 1: Stage Definition

**Actor:** Admin  
**Input:** Tournament with verified teams  
**Actions:**
1. Admin clicks "Auto-Define Stages" → system calculates optimal pipeline based on team count and group size
2. OR admin manually creates stages with custom names, types, group sizes, qualify counts
3. Admin can use a template (built-in or custom) to pre-fill the pipeline
4. Admin sets per-stage options: seeding method, points carry-forward, qualify count, custom point system

**Output:** `tournament_stages` rows created, tournament marked `is_multi_stage = true`

---

### Step 2: Group Draw

**Actor:** Admin  
**Trigger:** Admin clicks "Draw Groups" on a pending stage  
**Process:**
1. **For Stage 1:** Pull all verified, non-disqualified teams from `tournament_teams`
2. **For Stage N > 1:** Pull all teams with `is_qualified = true` from previous stage's `stage_group_teams`
3. Calculate distribution: `ceil(teamCount / teams_per_group)` groups
4. Apply seeding method:
   - `random`: Fisher-Yates shuffle, round-robin assignment
   - `serpentine`: Snake draft based on seed/ranking
   - `manual`: Admin assigns individually
5. **PREVIEW MODE:** Show proposed groups to admin without committing
6. Admin can: Approve ✓ / Redo ↺ / Edit manually ✎
7. On approve: Insert `stage_groups` and `stage_group_teams`, update stage status to `group_draw`

**Output:** Groups created, stage status = `group_draw`

---

### Step 3: Stage Activation

**Actor:** Admin  
**Trigger:** Admin confirms group draw  
**Process:**
1. Validate all groups have at least 1 team
2. Update stage status from `group_draw` → `ongoing`
3. Send notification to team captains with their group assignment
4. Log audit event

**Output:** Stage is now active, matches can be created and scored

---

### Step 4: Match Creation & Scoring

**Actor:** Admin (existing workflow — no changes needed)  
**Process:**
1. Admin creates matches linked to `stage_id` and `stage_group_id`
2. Admin enters scores via the existing score form (placement, kills, penalties)
3. **NEW:** On score save, trigger aggregation → recalculate `stage_group_teams.total_points` and `total_kills` for every team in that group from ALL match_results in that stage+group

**Output:** `match_results` + `match_player_results` saved, group standings updated

---

### Step 5: Score Aggregation (NEW — Critical)

**Trigger:** After any match_result insert/update/delete for a match linked to a stage_group  
**Process:**
1. Identify the `stage_group_id` of the match
2. For each team in that group:
   ```sql
   SELECT SUM(mr.points) as total_points, SUM(mr.kills) as total_kills
   FROM match_results mr
   JOIN tournament_matches tm ON mr.match_id = tm.id
   WHERE tm.stage_group_id = $group_id AND mr.team_id = $team_id
   ```
3. Update `stage_group_teams.total_points` and `total_kills`
4. Recalculate ranking for all teams in the group
5. Determine preliminary qualification status (for "on the bubble" badges)

**Idempotency guarantee:** Full recalculation from source, never incremental

---

### Step 6: Qualification Determination

**Actor:** System (auto) or Admin (manual)  
**Trigger:** Admin clicks "Complete Stage" or manually marks teams  
**Process:**
1. For each group in the stage:
   a. Rank all teams using the tie-breaking cascade:
      - Total Points DESC
      - Total Kills DESC
      - WWCD count DESC (number of #1 placements)
      - Highest single-match score DESC
      - If still tied → flag for admin
   b. Mark top `qualify_count` teams as `is_qualified = true`
   c. Mark remaining as `is_qualified = false`
2. Handle disqualified teams: always ranked last, cannot qualify
3. If `qualify_count` is NULL (final stage): no qualification, stage is terminal
4. Log all qualification decisions in audit table

**Output:** `stage_group_teams.is_qualified` and `qualification_rank` set for all teams

---

### Step 7: Team Promotion to Next Stage

**Trigger:** Stage marked as COMPLETED  
**Process:**
1. Collect all teams with `is_qualified = true` from all groups in completed stage
2. Find the next stage (by `stage_order`)
3. If `points_carry_forward = true` on completed stage:
   - Teams enter next stage with their `total_points` and `total_kills` from this stage
4. If `points_carry_forward = false`:
   - Teams enter next stage with `total_points = 0, total_kills = 0`
5. Generate groups for next stage using its seeding method
6. Update next stage status from `pending` → `group_draw`
7. Send advancement/elimination notifications to captains

**Output:** Next stage populated with promoted teams, notifications sent

---

### Step 8: Tournament Completion

**Trigger:** Final stage marked as COMPLETED  
**Process:**
1. Tournament status → `completed`
2. Final standings computed from the final stage's group standings
3. Winner determined (rank 1 in final stage)
4. Prize distribution applied if configured
5. Final leaderboard locked

---

## 4. Edge Case Handling

### Failed Attempts (Mid-Match Issues)
| Scenario | Handling |
|----------|----------|
| Match cancelled mid-game (server crash, DDoS) | Admin marks match as `pending`, removes partial scores. Reschedule match. |
| Team no-shows a match | Admin enters 0 kills, last-place placement. Or marks as DNF with penalty points. |
| Player disconnects | Handled in-game. Score reflects actual in-game performance. |

### Expired / Abandoned Scenarios
| Scenario | Handling |
|----------|----------|
| Stage has no matches after 7 days | System does NOT auto-expire. Admin must manually manage. |
| Team pays but never plays | Team remains registered. Admin can DQ for no-show. |
| Admin starts group draw but never confirms | Stage stays in `group_draw`. Can redo or proceed. |

### Duplicate / Cheating
| Scenario | Handling |
|----------|----------|
| Same players on two different teams | Banned entities system checks IGN at registration. Post-discovery: admin DQs both teams. |
| Team submits fake screenshots as proof of kills | Admin reviews dispute queue (future feature). Score is admin-entered from official match results. |
| Admin accidentally promotes wrong teams | Reopen completed stage → re-run qualification → re-promote. Full audit trail. |

### Ties at Cutoff Line
| Scenario | Handling |
|----------|----------|
| Teams 4 and 5 have identical stats (cutoff = 4) | Apply full tiebreaker cascade. If still tied: system flags both teams for admin decision. Admin can: pick one, expand cutoff to 5, or run a tiebreaker match. |

### Disqualification Mid-Tournament
| Scenario | Handling |
|----------|----------|
| Team DQ'd after groups are drawn | Team remains in group for record-keeping but `is_disqualified = true`. Their scores are zeroed or excluded from ranking. Next-best team does NOT auto-qualify unless admin triggers re-qualification. |
| Team DQ'd after promotion to next stage | Remove from next stage's group. If group is already ongoing with matches scored, admin decides: re-draw group or play short. |

### Requalification (Admin Override)
| Scenario | Handling |
|----------|----------|
| Admin wants to add a wildcard team that didn't qualify | Set `is_wildcard = true`, `is_qualified = true` on team's `stage_group_teams` entry. Team is promoted to next stage alongside regular qualifiers. |
| Tournament rules changed mid-qualifier (qualify_count increased) | Admin updates `qualify_count` on the stage, re-runs auto-qualify. System recalculates with new cutoff. |

---

## 5. Workflow Diagram (Mermaid)

```mermaid
flowchart TD
    A[Tournament Created] --> B[Registration Open]
    B --> C{Stages Defined?}
    C -->|No| D[Admin Creates Stages]
    C -->|Yes / Template| E[Stage 1: PENDING]
    D --> E

    E --> F[Group Draw Triggered]
    F --> G[Preview Groups]
    G --> H{Admin Approves?}
    H -->|Redo| F
    H -->|Approve| I[Stage: GROUP_DRAW]
    I --> J[Admin Confirms → ONGOING]

    J --> K[Matches Created & Scored]
    K --> L[Score Aggregation Runs]
    L --> M[Rankings Updated in Real-Time]

    M --> N{All Matches Complete?}
    N -->|No| K
    N -->|Yes| O[Admin Completes Stage]

    O --> P[Qualification Determined]
    P --> Q[Tie-Breakers Applied]
    Q --> R{Ties Resolved?}
    R -->|No| S[Admin Resolves Manually]
    R -->|Yes| T[Teams Promoted to Next Stage]
    S --> T

    T --> U{Is Final Stage?}
    U -->|No| E2[Next Stage: PENDING]
    U -->|Yes| V[Tournament COMPLETED]

    E2 --> F2[Group Draw for Next Stage]
    F2 --> G
```
