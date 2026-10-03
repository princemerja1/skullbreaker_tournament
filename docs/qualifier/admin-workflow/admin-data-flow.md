# DATA FLOW, TRANSACTION BOUNDARIES & CONSISTENCY MODEL
## Agent 9: Data & State Consistency Specialist

---

## 1. Database Entity Interaction Map

```
                  ┌──────────────────────┐
                  │     tournaments      │
                  └──────────┬───────────┘
                             │ 1:N
        ┌────────────────────┴────────────────────┐
        ▼                                         ▼
┌──────────────────┐                     ┌──────────────────┐
│ tournament_teams │                     │tournament_stages │
└───────┬──────────┘                     └────────┬─────────┘
        │                                         │ 1:N
        │                                         ▼
        │                                ┌──────────────────┐
        │                                │   stage_groups   │
        │                                └────────┬─────────┘
        │                                         │ 1:N
        │ 1:N (cross-ref)                         ├────────────────────────┐
        ▼                                         ▼                        ▼
┌─────────────────────────┐              ┌──────────────────┐    ┌──────────────────┐
│    stage_group_teams    │◄─────────────┤tournament_matches│    │qualification_snap│
│(total_points, kills,    │              └────────┬─────────┘    └──────────────────┘
│ wwcd_count, best_match) │                       │ 1:N
└─────────────────────────┘                       ▼
                                         ┌──────────────────┐
                                         │  match_results   │
                                         │(placement, kills)│
                                         └──────────────────┘
```

---

## 2. Admin Operation Database Mutations & Transaction Boundaries

### Operation A: Commit Group Draw (`generateStageGroups`)
* **Tables Affected:**
  - `stage_groups`: Existing groups for this stage deleted; $K$ new groups inserted.
  - `stage_group_teams`: Records inserted for each team with `seed` and initial counters (0).
  - `tournament_stages`: `status` updated to `group_draw` / `ongoing`.
  - `audit_logs`: Inserted record describing draw distribution.
* **Invariant:** Original `tournament_teams.room_slot` must remain **completely untouched**. Only `stage_group_teams.seed` receives the draw slot.
* **Failure Handling:** If group team insertion fails halfway, the outer operation rolls back; stage remains in previous state.

### Operation B: Save Match Scores (`bulkSubmitMatchScores`)
* **Tables Affected:**
  - `match_results`: Upserted by composite key `(match_id, team_id)`.
  - `match_player_results`: Upserted for player kill details.
  - `tournament_matches`: `status` updated to `'completed'`.
  - `stage_group_teams`: Updated via `aggregateGroupScores(stage_group_id)`:
    $$\text{total\_points} = \sum \text{match\_results.points}$$
    $$\text{total\_kills} = \sum \text{match\_results.kills}$$
    $$\text{wwcd\_count} = \text{count}(\text{placement} = 1)$$
    $$\text{best\_match\_score} = \max(\text{match\_results.points})$$
  - `audit_logs`: Inserted record with actor ID and scores summary.
* **Consistency Guarantee:** Idempotent full aggregation means even if network retries execute 3 times, the calculated standings are identical.

### Operation C: Complete Stage & Promote (`promoteQualifiedTeamsToNextStage`)
* **Tables Affected:**
  - `qualification_snapshots`: **INSERT** 1 row containing complete JSON array of ranked teams, tiebreaker flags, and timestamps.
  - `stage_group_teams`: **INSERT** $M$ advancing teams into the next stage's groups.
    - If `points_carry_forward == true`: `total_points`, `total_kills`, `wwcd_count` copied.
    - If `false`: all counters set to 0.
  - `tournament_stages`:
    - Current stage: `status = 'completed'`.
    - Next stage: `status = 'ongoing'`.
  - `audit_logs`: **INSERT** record capturing promotion timestamp and advancing roster.
* **Atomicity Rule:** The snapshot creation, next stage team population, and stage status transition must execute sequentially within the server action. If next stage insertion fails, current stage status is not marked `completed`.
