# 09 — Edge Cases & Failure Analysis
## Agent 11: Product/UX Edge-Case Analyst

---

## 1. "What Happens If..." Matrix

### 1A. User / Network Failures

| Scenario | Component | Impact | Handling |
|----------|-----------|--------|----------|
| Admin closes browser mid-score-entry | Score form | Unsaved scores lost | Form state is client-only; scores only persist on explicit save. No partial saves. |
| Internet disconnects during score save | Score form → server action | Server action may or may not complete | **Idempotent save:** if the action completed, aggregation ran. If not, admin re-submits. No double-counting due to full recalculation. |
| Admin's browser crashes during group draw | Group draw | If preview mode: nothing saved. If committing: may partially complete. | **Mitigation:** Group draw commits in a batch (all groups in one insert). If insert fails, nothing is created. If it succeeds, all groups exist. |
| Server crashes mid-promotion | Stage completion | Partially promoted teams | **Mitigation:** Check if next stage already has groups before re-running. `promoteQualifiedTeams` clears next stage groups before creating new ones (idempotent). |

### 1B. Database Failures

| Scenario | Impact | Handling |
|----------|--------|----------|
| Supabase temporarily unavailable (maintenance window) | All operations fail | Server actions return error; RSC pages show error boundary. Data is consistent when DB comes back. |
| Database connection pool exhausted | Write operations timeout | Supabase handles connection pooling (PgBouncer). If exhausted, requests queue and eventually timeout. Admin gets error, retries. |
| RLS policy blocks legitimate operation | Mutation fails silently or with permission error | All admin mutations use service_role (bypasses RLS). Only risk is if service_role key is rotated. |

### 1C. Timer & Scheduling Edge Cases

| Scenario | Impact | Handling |
|----------|--------|----------|
| Admin sets a match scheduled_time but match never happens | Match stays in `pending` status forever | No auto-expiry. Admin must manage manually. Stage cannot complete until match is scored or deleted. |
| Two admins complete the same stage simultaneously | Double promotion attempt | **Mitigation:** `promoteQualifiedTeams` deletes next stage's existing groups before creating new ones. Second call overwrites the first (same result since qualification is deterministic). |
| Admin changes timezone | Timestamps are stored in UTC (`timestamptz`) | All `created_at`, `scheduled_time` are UTC. Frontend renders in user's local timezone. No impact on logic. |

### 1D. Scoring Edge Cases

| Scenario | Impact | Handling |
|----------|--------|----------|
| Admin saves scores twice for the same match | Aggregation recalculates from source | `match_results` uses upsert (INSERT ON CONFLICT UPDATE) by `(match_id, team_id)`. Aggregation is idempotent. No double-counting. |
| Admin enters 0 kills and 0 placement for a team | Team gets 0 points for that match | Valid scenario (team was absent or didn't participate). |
| Admin enters placement > 16 (invalid) | Match result has unexpected placement | **Mitigation:** Zod validation on score form: `placement: z.number().min(1).max(16)`. Server-side validation too. |
| Admin enters negative kills | Negative score | **Mitigation:** Zod validation: `kills: z.number().min(0)`. |
| Admin scores a match that isn't linked to any stage/group | Score saved but not reflected in group standings | **Mitigation:** Warning in UI: "This match is not linked to a stage group. Scores won't appear in group standings." |
| Team has scores in multiple groups within same stage | Score counted in both groups | **Prevented by:** UNIQUE constraint `unique_team_per_group` on `stage_group_teams`. Team can only be in one group per stage. |

### 1E. Qualification Edge Cases

| Scenario | Impact | Handling |
|----------|--------|----------|
| Two teams get identical stats at cutoff | Both flagged as tied | System flags tie in `tiebreaker_flags`. Admin must resolve manually (expand cutoff, pick one, or schedule tiebreaker match). |
| Admin changes qualify_count after qualification is determined | Previous qualification is invalidated | **Mitigation:** Re-running `determineQualification` with new count recalculates from scratch. Previous snapshot preserved for comparison. |
| Disqualified team was in a qualifying position | Team below cutoff doesn't auto-advance | **Behavior:** DQ'd team drops to bottom of rankings. Team at rank (cutoff+1) does NOT auto-advance unless admin re-runs qualification. This is intentional — admin must explicitly trigger requalification after DQ. |
| All teams in a group are disqualified | No teams qualify from this group | Valid (edge case). Fewer teams in next stage. System handles this gracefully. |
| qualify_count is larger than the number of teams in the group | All non-DQ teams qualify | Valid. If qualify_count = 8 and group has 6 teams, all 6 qualify. |
| qualify_count is 0 | No teams qualify | Valid but unusual. Stage effectively terminates. |

### 1F. Stage Lifecycle Edge Cases

| Scenario | Impact | Handling |
|----------|--------|----------|
| Admin tries to complete a stage with no matches | Premature completion | **Guard:** Stage completion requires at least 1 completed match with results. Error thrown if not. |
| Admin tries to draw groups when no teams are verified | Empty groups | **Guard:** `generateStageGroups` throws "No verified teams available" error. |
| Admin deletes a stage that has completed matches | Cascading deletion via ON DELETE CASCADE | Stage deletion cascades to: stage_groups → stage_group_teams. Matches with `stage_id` FK are set to NULL (not cascaded). Match results preserved. |
| Admin deletes the final stage | Tournament has no final stage | Valid. Tournament can still function with remaining stages. |
| Admin reorders stages after groups are drawn | Stage order changes but groups are still linked to original stage IDs | **Behavior:** Stage reordering updates `stage_order` only. Groups, teams, and matches remain linked by stage UUID (not order number). No data corruption. |
| Tournament is completed but admin wants to add a new stage | Cannot add stage to completed tournament | **Guard:** Should warn but allow (admin may be running additional rounds). Status remains `completed` unless admin re-opens. |

### 1G. Concurrency Edge Cases

| Scenario | Impact | Handling |
|----------|--------|----------|
| Two admins save scores for different matches in the same group simultaneously | Both aggregations run | Both call `aggregateGroupScores(groupId)`. Full recalculation means the last one to complete reflects all data correctly. Eventual consistency within milliseconds. |
| Admin saves scores while another admin is completing the stage | Race condition: stage completion uses stale data | **Mitigation:** `completeStage` calls `aggregateGroupScores` as its first step, ensuring fresh data before qualification determination. |
| Admin regenerates groups while another admin is creating matches for those groups | Matches linked to deleted group IDs | **Mitigation:** `generateStageGroups` unlinks matches from groups (sets `stage_group_id = null`) before deleting groups. Matches are preserved but need re-linking. |

### 1H. Data Integrity Edge Cases

| Scenario | Detection | Recovery |
|----------|-----------|----------|
| `stage_group_teams.total_points` doesn't match `SUM(match_results.points)` | Admin runs consistency check | Re-run `aggregateGroupScores` for the affected group |
| Team exists in two groups within the same stage | UNIQUE constraint `unique_team_per_group` prevents this at DB level | Cannot happen. If constraint is somehow violated: admin moves team to correct group. |
| Qualification snapshot disagrees with current `is_qualified` values | Admin compares snapshot vs current state | Indicates manual override was applied after algorithmic qualification. Audit log shows who changed it. |
| Orphaned `stage_group_teams` entries (stage deleted but entries remain) | ON DELETE CASCADE handles this | Cannot happen. If somehow orphaned: admin cleans up manually. |

---

## 2. Failure Recovery Procedures

### 2A. Score Aggregation Out of Sync

**Symptom:** Group standings don't match match results.
**Detection:** Admin notices discrepancy, or runs consistency check.
**Recovery:**
1. Go to admin qualifier page
2. Click "Recalculate Standings" for the affected group
3. `aggregateGroupScores(groupId)` runs full recalculation
4. Verify standings match

### 2B. Promotion Partially Failed

**Symptom:** Some teams appear in next stage, others don't.
**Detection:** Admin checks next stage's groups, sees incomplete roster.
**Recovery:**
1. Re-run `promoteQualifiedTeams(currentStageId, tournamentId)`
2. Function clears next stage's groups and recreates from scratch (idempotent)
3. Verify all qualified teams appear in next stage

### 2C. Wrong Teams Qualified

**Symptom:** Admin realizes qualification was run with wrong cutoff or before all matches were scored.
**Detection:** Admin review or dispute from team captain.
**Recovery:**
1. Reopen completed stage (superadmin only)
2. Score any remaining matches
3. Re-run qualification with correct parameters
4. Re-promote teams
5. Audit log shows the correction chain

### 2D. Entire Stage Needs Redo

**Symptom:** Stage data is corrupted or fundamentally wrong.
**Recovery:**
1. Delete the stage (cascades to groups and team assignments)
2. Recreate stage with correct configuration
3. Re-generate groups
4. Re-score matches (or re-link existing matches to new groups)
5. Complete stage and promote

---

## 3. Known Limitations

| Limitation | Impact | Future Fix |
|-----------|--------|-----------|
| No WebSocket realtime updates | Leaderboard requires page refresh | Add Supabase Realtime channel for match_results |
| In-memory rate limiter resets on cold start | Brief window of unthrottled access | Migrate to Redis/Upstash KV |
| No automated scheduling | Matches must be manually created and timed | Add scheduled job system |
| No participant-facing stage progress | Participants don't know which stage is active without visiting the page | Add push notifications for stage changes |
| Single audit log table may grow large | Performance degradation after millions of entries | Add partitioning by created_at or archival policy |
