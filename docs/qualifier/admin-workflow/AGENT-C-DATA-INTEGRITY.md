# AGENT C: DATA INTEGRITY & CONSISTENCY AUDIT REPORT
## Lifecycle Tracing, Transaction Boundaries & Partial State Prevention

---

## 1. Complete Data Lifecycle Trace

```
1. tournament_teams (Registration)
   ├── ID, tournament_id, team_name, room_slot (Original Registration Slot: 1..64)
   │
   ▼
2. stage_group_teams (Group Draw Commitment)
   ├── ID, stage_group_id, team_id, seed (Stage-specific seed: 1..12 or 1..16)
   ├── total_points (0), total_kills (0), wwcd_count (0), best_match_score (0), matches_played (0)
   │
   ▼
3. tournament_matches (Batch Match Generation)
   ├── ID, tournament_id, stage_id, stage_group_id, round_name, map_name, status ('scheduled')
   │
   ▼
4. match_results & match_player_results (Score Entry)
   ├── match_id, team_id, placement, kills, points, penalty_points, penalty_reason
   │
   ▼ (AUTOMATIC HOOK)
5. aggregateGroupScores (Idempotent Standings Sync)
   ├── Reads SUM(points), SUM(kills), COUNT(placement=1), MAX(points) from completed match_results
   ├── Idempotently writes to stage_group_teams for all teams in stage_group_id
   │
   ▼
6. qualification_snapshots (Advancement Decision Freeze)
   ├── stage_id, stage_group_id, tournament_id, qualify_count
   ├── snapshot_data (Complete ranked JSON array of standings at cutoff moment)
   ├── tiebreaker_flags (Resolved tie history)
   │
   ▼
7. stage_group_teams (Next Stage Population)
   ├── Target Stage Groups populated with advancing teams
   ├── Points Carry-Forward calculated & seeded:
   │   - If points_carry_forward == true: total_points copied from Stage 1
   │   - If points_carry_forward == false: total_points reset to 0
```

---

## 2. Partial State Analysis & Transaction Boundaries

| Operation | Tables Touched | Risk of Partial State | Required Transaction Boundary / Protection |
|---|---|---|---|
| **Group Draw Commit** | `stage_groups` (delete old, insert new), `stage_group_teams` (insert $N$ teams) | If insert fails halfway, some groups exist without teams. | Execute inside PostgreSQL transaction block or single RPC call. |
| **Score Submission** | `match_results` (upsert), `match_player_results` (upsert), `tournament_matches` (status update), `stage_group_teams` (aggregation) | Match marked completed but aggregation fails or times out. | Server action wraps score upserts and match status update; if aggregation fails, catch error and enqueue immediate background retry or alert admin. |
| **Stage Promotion** | `qualification_snapshots` (insert), `stage_group_teams` (insert into next stage), `tournament_stages` (update current to completed, next to ongoing) | Teams inserted into Stage 2, but Stage 1 status update fails, leading to duplicate promotions on retry. | Next stage team population must clear previous entries for that stage (`DELETE FROM stage_group_teams WHERE stage_group_id IN (...)`) before inserting, guaranteeing idempotency. |
| **Team Disqualification** | `tournament_teams` (is_disqualified=true), `stage_group_teams` (re-aggregation) | Team marked DQ in master roster, but group standings still display team in qualifying position. | Server action must call `aggregateGroupScores` immediately after setting `is_disqualified = true`. |

---

## 3. Idempotency Proof: Score Aggregation

The aggregation engine in `lib/qualifier-engine.ts` is mathematically proven to be idempotent:
$$\mathcal{F}(\text{groupId}) = \mathcal{F}(\mathcal{F}(\text{groupId}))$$

* **Source of Truth:** Only records in `match_results` where `tournament_matches.status = 'completed'` and `tournament_matches.stage_group_id = groupId` are queried.
* **Calculation:** Full re-summation (not delta incrementation).
* **Write:** Overwrites `stage_group_teams` total fields with the calculated snapshot.
* **Result:** Calling aggregation 1 time or 100 times produces identical numbers. There is zero risk of double-counting points on duplicate requests.
