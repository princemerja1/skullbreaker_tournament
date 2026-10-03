# ADVANCEMENT & QUALIFICATION WORKFLOW: STANDINGS TO PROMOTION
## Agent 6: Advancement / Qualification Specialist

---

## 1. The Core Advancement Dilemma

> **Cardinal Rule:** Never let an admin accidentally advance teams without completely understanding and auditing the result.

Advancing teams is the most consequential operation in a qualifier. Once teams are promoted:
* Next stage groups are formed.
* Public brackets and schedules are generated.
* Eliminated teams may leave the venue, turn off devices, or disconnect.
* **Rolling back a botched promotion is catastrophic.**

Therefore, advancement must follow a strict **4-Step Controlled Protocol**:
```
[ Step 1: Pre-Flight Integrity Check ]
                  │
                  ▼
[ Step 2: Algorithmic Qualification Simulation ]
                  │
                  ▼
[ Step 3: Visual Advancement Preview & Verification ]
                  │
                  ▼
[ Step 4: Atomic Two-Phase Commit & Snapshotting ]
```

---

## 2. Pre-Flight Stage Completion Checks

Before the system even allows the operator to click **"Preview Advancement"**, the backend validates the following checklist:

| Check Item | Validation Rule | Action if Failed |
|---|---|---|
| **Match Completion** | Every scheduled match in the stage must have `status = 'completed'`. | Red Banner: *"Cannot advance: Group B Match 3 is still pending"*. |
| **Score Completeness** | Every completed match must have score entries for all participating teams. | Red Banner: *"Missing scores for 2 teams in Match 1"*. |
| **Standings Freshness** | Standing aggregate timestamps $\ge$ latest `match_results` timestamp. | System auto-triggers `aggregateGroupScores()`. |
| **Cutoff Boundary Cleanliness** | Deterministic tiebreaker cascade resolves rank $N$ vs $N+1$. | Amber Banner: *"Unresolved tie at qualification cutoff line"*. (Blocks advancement until resolved). |
| **Downstream Stage Preparedness** | Next stage exists, is in `pending` status, and has adequate capacity. | Warning: *"Next stage 'Semi-Finals' has capacity for 24 teams, but 32 teams qualify"*. |

---

## 3. The 5-Level Deterministic Tiebreaker Cascade

When teams have identical total points, the tie is broken in strict order by `compareTeams()`:

```
Level 0: Disqualification Status
   └── Disqualified teams are always placed at the bottom regardless of score.

Level 1: Total Points
   └── Higher points wins.

Level 2: Total Kills
   └── If points are equal, team with more total kills wins.

Level 3: Total WWCD Count (Chicken Dinners / Booyahs)
   └── If points and kills are equal, team with more 1st-place finishes wins.

Level 4: Best Single Match Score
   └── If all above are equal, team with the highest individual match score wins.

Level 5: Unresolvable Cutoff Tie
   └── If teams are tied across all 5 metrics AND straddle the cutoff boundary (Rank N vs Rank N+1),
       an amber flag is raised and the system blocks promotion.
```

### Unresolvable Cutoff Tie Resolution Options for Admin:
If Level 5 is reached at the cutoff boundary:
1. **Schedule Sudden-Death Match:** Create a 1-match playoff lobby between the tied teams.
2. **Expand Cutoff:** If tournament rules allow, admin expands cutoff from Top $N$ to Top $N+1$ (with automatic warning if downstream group capacity allows).
3. **Manual Tiebreaker Override:** Admin selects the qualifying team based on external rulebook (e.g. head-to-head match, coin toss), entering a mandatory audit justification note.

---

## 4. The Advancement Preview Experience

When the operator clicks **"Preview Advancement"**, the `AdvancementPreviewModal` renders:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ADVANCEMENT AUDIT PREVIEW — Stage 1 ➔ Stage 2 (Semi-Finals)               │
├─────────────────────────────────────────────────────────────────────────────┤
│  Pipeline Summary:                                                          │
│  • Stage 1 Groups: 4 groups (A, B, C, D)                                    │
│  • Rule: Top 6 teams per group advance                                      │
│  • Total Promoting Teams: 24 Teams                                          │
│  • Points Carry-Forward: [ ENABLED: Accumulated points carry to Stage 2 ]   │
├─────────────────────────────────────────────────────────────────────────────┤
│  GROUP A STANDINGS                                                          │
│  Rank  Team Name           Pts  Kills  WWCD  Best  Carry-Forward Status     │
│  ─────────────────────────────────────────────────────────────────────────  │
│  #1    Team Soul            54    32     2    26   +54 pts       QUALIFIED  │
│  #2    GodLike Esports      48    28     1    22   +48 pts       QUALIFIED  │
│  ...                                                                        │
│  #6    Revenant             26    14     0    14   +26 pts       QUALIFIED  │
│  ══════════════════════ QUALIFICATION CUTOFF LINE ═════════════════════════ │
│  #7    Entity Gaming        24    12     0    12     0 pts       ELIMINATED │
│  #8    Hydra Official       19     8     0     9     0 pts       ELIMINATED │
├─────────────────────────────────────────────────────────────────────────────┤
│  TARGET DISTRIBUTION IN STAGE 2:                                            │
│  • Stage 2 - Group A: 12 teams (Seeded from Group A/C qualifiers)           │
│  • Stage 2 - Group B: 12 teams (Seeded from Group B/D qualifiers)           │
├─────────────────────────────────────────────────────────────────────────────┤
│  [ Cancel & Review Standings ]           [ ✓ CONFIRM & COMMIT PROMOTION ]   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Promotion Commit & Snapshot Persistence

When the admin clicks **"Confirm & Commit Promotion"**, the backend executes:

1. **Snapshot Creation (`qualification_snapshots`):**
   - Stores full JSON snapshot of all group standings, tiebreaker flags, and timestamp.
   - Sets `determined_by = admin.user.id`.
   - Sets `determination_method = 'auto'` (or `'manual_override'` if tiebreak was adjusted).
2. **Next Stage Group Seeding (`stage_group_teams`):**
   - Clears any previous ghost entries in the target stage.
   - Inserts the 24 advancing teams into Stage 2 groups.
   - If `points_carry_forward == true`: sets `total_points`, `total_kills`, `wwcd_count` to their carried-forward totals.
   - If `points_carry_forward == false`: initializes starting values to 0.
3. **Stage Status Locking:**
   - Current stage status set to `completed`.
   - Next stage status set to `ongoing` / `ready`.
4. **Audit Logging (`audit_logs`):**
   - Action: `teams_promoted_to_next_stage`.
   - Previous state: `Stage 1 ongoing`.
   - New state: `Stage 1 completed, Stage 2 populated with 24 teams`.
5. **Public UI Broadcast:**
   - Cache tags invalidated: `tournament_[id]_stages`, `tournament_[slug]`.
   - Public team cards and leaderboards show emerald `QUALIFIED` badges.
