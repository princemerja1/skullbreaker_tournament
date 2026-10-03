# AGENT B: STATE MACHINE AUDIT REPORT
## Comprehensive Multi-Entity State Matrix & Impossible State Analysis

---

## 1. Multi-Entity State Machine Matrix

| Entity | State | Allowed Next States | Trigger Action | Who Can Trigger | Side Effects & Invariants |
|---|---|---|---|---|---|
| **Tournament** | `upcoming` | `registration` | Admin opens registration | Admin | Enables public registration form. |
| | `registration` | `registration_locked` | Admin locks registration | Admin | Freezes player IGNs, team names, and registration room slots. |
| | `registration_locked` | `ongoing`, `registration` | Admin starts tournament or reopens reg | Admin | Stage 1 becomes ready for draw. |
| | `ongoing` | `completed` | All stages completed | Admin | Podium crowned, public bracket sealed. |
| | `completed` | `ongoing` | Emergency reopen | Superadmin | Requires audit log with reason. |
| **Stage** | `pending` | `configuration_locked`, `group_draw` | Admin locks config or draws groups | Admin | Verifies upstream stage is completed. |
| | `group_draw` | `ongoing`, `pending` | Admin approves draw (ongoing) or resets (pending) | Admin | `stage_group_teams` committed. Group seeds assigned. |
| | `ongoing` | `completed` | Admin commits advancement | Admin | Requires all matches completed & 0 cutoff ties. Snapshots written. |
| | `completed` | `ongoing` | Emergency reopen | Superadmin | Flags downstream stage groups as potentially stale. |
| **Group** | `draft` | `seeded` | Group draw committed | Admin | Teams assigned to group. |
| | `seeded` | `active` | First match created/live | Admin | Teams actively competing. |
| | `active` | `completed` | All group matches finished | System / Admin | Group standings sealed. |
| **Match** | `scheduled` | `live`, `cancelled` | Admin sets live or room credentials | Admin | Room ID/password broadcasted. |
| | `live` | `completed`, `scheduled` | Match concluded, scores submitted | Scorekeeper | Triggers `aggregateGroupScores`. |
| | `completed` | `live` (Correction) | Admin unlocks for correction | Admin | Re-triggers `aggregateGroupScores`, audits diff. |
| **Match Result** | `draft` | `submitted` | Scorekeeper submits form | Scorekeeper | Upserted to `match_results`. |
| | `submitted` | `verified` | Admin verifies score | Admin | Locks form against casual edits. |
| | `verified` | `submitted` (Correction) | Admin unlocks for correction | Admin | Requires correction reason. |
| | `verified` | `locked` | Associated stage completed | System | 100% immutable. |
| **Team (Stage)** | `assigned` | `seeded` | Group draw approved | Admin | Receives group seed. |
| | `seeded` | `competing` | Matches in progress | System | Points accumulating. |
| | `competing` | `qualified_pending` | Rank $\le$ Cutoff | System | Highlighted above cutoff line. |
| | `competing` | `eliminated_pending`| Rank $>$ Cutoff | System | Highlighted below cutoff line. |
| | `competing` | `cutoff_tied` | Tie at cutoff boundary | System | Triggers amber exception banner. |
| | Any | `disqualified` | Admin applies DQ | Admin | Level 0 tiebreaker sinks team to bottom; group scores re-aggregated. |
| **Advancement** | `idle` | `simulated` | Admin clicks "Preview Advancement" | Admin | Dry-run in memory; zero DB writes. |
| | `simulated` | `committed` | Admin confirms modal | Admin | Snapshots created; teams written to next stage; current stage completed. |
| | `simulated` | `blocked_tie` | Cutoff tie detected | System | Promotion disabled until resolved. |
| **Snapshot** | `none` | `persisted` | Stage advancement committed | System (Atomic) | Written to `qualification_snapshots`. Immutable public audit record. |

---

## 2. Impossible States Audit (The "Illegal Paradoxes")

During real tournament operations, async distributed operations can lead to dangerous "impossible" states. Here is the catalog of identified illegal states and their technical guardrails:

### Impossible State 1: Stage = COMPLETED, but Match = SCHEDULED / LIVE
* **The Paradox:** The admin marks a stage as completed, but 1 or more group matches were never played or scored.
* **Why it happens:** Admin gets confused about match count, or intentionally skips a dead-rubber match.
* **Impact:** Inaccurate leaderboard, teams qualified on unequal match counts ($2$ matches vs $3$ matches).
* **Enforced Guardrail:** In `updateStageStatus` / `promoteQualifiedTeamsToNextStage`, add SQL check:
  ```sql
  SELECT COUNT(*) FROM tournament_matches 
  WHERE stage_id = :stageId AND status != 'completed';
  -- IF count > 0, REJECT WITH FATAL ERROR
  ```

### Impossible State 2: Stage = ADVANCED, but Qualification Snapshot Missing
* **The Paradox:** Teams were promoted to Stage 2, but the snapshot row in `qualification_snapshots` failed to write due to a transient database error.
* **Why it happens:** Promotion code executed stage status update and group insertions, but snapshot insertion was outside the transaction boundary.
* **Impact:** Dispute arises; admin has zero historical proof of what the standings were when the cutoff was drawn.
* **Enforced Guardrail:** Wrap promotion and snapshot creation in a single Supabase RPC or strict sequence where `status = 'completed'` only executes IF snapshot insert returns success.

### Impossible State 3: Group = DRAWN, but Teams Not Assigned to Group
* **The Paradox:** A group exists with 0 teams, or fewer teams than required (e.g. 5 teams instead of 12).
* **Why it happens:** Total verified teams did not divide evenly, or group draw failed halfway during batch insert.
* **Enforced Guardrail:** `generateStageGroups` must validate that every generated group has $\ge \text{minimum teams}$, and total assigned teams equals total eligible teams.

### Impossible State 4: Match = VERIFIED, but Score Results Missing
* **The Paradox:** Admin toggles match status to `completed` or `verified`, but no team scores exist in `match_results`.
* **Why it happens:** Admin clicked status dropdown on match card instead of submitting scores through the scorekeeper form.
* **Enforced Guardrail:** `tournament_matches.status` CANNOT be set to `'completed'` unless at least 1 record exists in `match_results` for that `match_id`.

### Impossible State 5: Advancement = COMMITTED, but Next Stage Does Not Exist
* **The Paradox:** Stage 1 completes, but there is no Stage 2 defined in the tournament pipeline.
* **Why it happens:** Admin deleted Stage 2 or created a single qualifier stage expecting manual handling.
* **Impact:** System crashes when looking for target stage.
* **Enforced Guardrail:** Check if current stage is the final stage. If final stage: transition tournament status to `completed` (Podium state). If intermediate stage: target stage ID must exist and have status `pending`.
