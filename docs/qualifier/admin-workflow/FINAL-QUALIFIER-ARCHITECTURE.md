# FINAL QUALIFIER ARCHITECTURE — Implementation Roadmap
## Agent 12: Principal Architect / Reviewer + Implementation Plan

---

## Part A: Cross-Document Review

### Contradictions Found & Resolved

| ID | Issue | Resolution |
|----|-------|------------|
| REV-01 | System architecture says "NOT a database trigger" for aggregation, but database design includes `aggregate_group_scores` PG function | **Resolved:** Keep the PG function as a utility callable via `supabase.rpc()`. Primary invocation is from server action. PG function provides a fallback for manual recalculation via SQL Editor. |
| REV-02 | Score form currently stores `score` as a separate column from `points` | **Resolved:** `score` is legacy. Going forward, `points = placement_points + kill_points`. `score` should equal `points - penalty_points`. Aggregation uses `points` column only. |
| REV-03 | `tournament_teams.room_slot` overwritten during group draw vs stage-specific seeding | **Resolved:** STOP overwriting `room_slot` on `tournament_teams`. Seeding is per-group via `stage_group_teams.seed`. Room slot on tournament_teams is the original registration order. |

### Security Gaps Found & Resolved

| ID | Gap | Resolution |
|----|-----|------------|
| SEC-01 | Audit log RLS policy says "superadmin only for SELECT" but the policy in migration is "public read" | **Resolved:** Audit logs should NOT be publicly readable. Change RLS to service-role only. Admin reads via server action with `requirePlatformAdmin(['superadmin'])`. |
| SEC-02 | `qualification_snapshots` has public read policy | **Resolved:** Keep public read — snapshots contain non-sensitive tournament data. Teams can verify their qualification is legitimate. |

### Missing Pieces Found & Added

| ID | Missing | Added To |
|----|---------|----------|
| ADD-01 | No "Recalculate Standings" admin button | Frontend architecture — add to group management UI |
| ADD-02 | No consistency check tool for admins | Frontend architecture — add health check button to qualifier page |
| ADD-03 | `aggregate_group_scores` PG function needs to handle penalty_points | Database design — aggregation uses `points` column which already includes penalties |

---

## Part B: Existing Feature Classification

| Feature | Classification | Action |
|---------|---------------|--------|
| Multi-stage pipeline (stages, groups, group_teams) | **KEEP** | No schema changes |
| Auto-define stages from team count | **KEEP** | No changes |
| Group draw (random, serpentine, manual) | **EXTEND** | Add preview mode |
| Auto-qualify top N per group | **REFACTOR** | Extract to qualifier-engine.ts, add tiebreakers |
| Promote qualified teams to next stage | **EXTEND** | Add points carry-forward |
| Manual qualification override | **KEEP** | Add audit logging |
| Move team between groups | **KEEP** | Add audit logging |
| Bracket view (public) | **EXTEND** | Add advancement highlighting |
| Stage pipeline view (public) | **EXTEND** | Add active stage indicator |
| Group standings page | **EXTEND** | Add qualification badges |
| Leaderboard with cutoff line | **EXTEND** | Add group filter tabs |
| Disqualification system | **KEEP** | No changes |
| Banned entities | **KEEP** | No changes |
| Match scoring | **EXTEND** | Add aggregation trigger |
| Admin guard | **KEEP** | Use existing for all new actions |
| Rate limiter | **KEEP** | No changes for now |
| **Score aggregation engine** | **NEW** | `lib/qualifier-engine.ts` |
| **Tiebreaker cascade** | **NEW** | `lib/qualifier-engine.ts` |
| **State machine validation** | **NEW** | `lib/qualifier-engine.ts` |
| **Audit logging** | **NEW** | `lib/audit-log.ts` |
| **Qualification snapshots** | **NEW** | DB table + qualifier-engine |
| **Admin qualifier UI** | **NEW** | `app/admin/tournaments/[id]/qualifier/` |
| **Qualification badges** | **NEW** | `components/tournaments/qualification-badge.tsx` |
| **Group filter tabs** | **NEW** | Leaderboard enhancement |
| **Stage progress timeline** | **NEW** | `components/tournaments/stage-progress-timeline.tsx` |

---

## Part C: Implementation Phases & Task Breakdown

---

### Phase 1: Database Foundation

#### QUAL-DB-001 — Create qualifier system migration

**Objective:** Add new tables and columns to support audit logging, qualification snapshots, and tiebreaker data.

**Files:**
- NEW: `supabase/migrations/20261001000000_qualifier_system_enhancements.sql`

**Dependencies:** None

**Implementation:**
1. Create migration file with SQL from database design doc (section 6)
2. Fix audit_logs RLS: change public read to service-role only
3. Add all indexes specified in database design

**Database Changes:** 
- New table: `audit_logs`
- New table: `qualification_snapshots`
- New columns on `stage_group_teams`: `wwcd_count`, `best_match_score`, `matches_played`
- New composite index: `idx_sgt_ranking`
- New PG function: `aggregate_group_scores`

**Testing:**
- Run migration on dev/staging Supabase
- Verify tables created with correct columns and constraints
- Verify RLS policies applied
- Verify PG function callable via `supabase.rpc()`

**Acceptance Criteria:**
- Migration runs without errors
- `audit_logs` table exists with correct schema
- `qualification_snapshots` table exists with correct schema
- `stage_group_teams` has new columns with default values
- Existing data is not affected

**Risk:** LOW — All changes are additive.

---

#### QUAL-DB-002 — Update schema.sql reference file

**Objective:** Keep the schema reference file in sync with actual database.

**Files:**
- MODIFY: `supabase/schema.sql` — Add new tables and columns
- DELETE: `supabase/sp_schema.sql` — Remove outdated duplicate

**Dependencies:** QUAL-DB-001

**Implementation:**
1. Add `audit_logs` and `qualification_snapshots` table definitions to `schema.sql`
2. Update `stage_group_teams` definition with new columns
3. Delete `sp_schema.sql` (outdated, contradicts main schema)

**Acceptance Criteria:**
- `schema.sql` reflects actual database state
- `sp_schema.sql` removed

**Risk:** LOW — Reference file only, no runtime impact.

---

### Phase 2: Core Qualifier Engine

#### QUAL-ENGINE-001 — Create qualifier-engine.ts

**Objective:** Central module with all qualifier business logic as testable pure functions.

**Files:**
- NEW: `lib/qualifier-engine.ts`
- NEW: `types/qualifier.ts` (new types)

**Dependencies:** QUAL-DB-001

**Implementation:**
1. Create `types/qualifier.ts` with interfaces:
   - `TeamStanding`, `GroupStandings`, `QualificationResult`, `TiebreakerFlag`, `CarryForwardData`, `AdvancementPreview`
2. Create `lib/qualifier-engine.ts` with functions:
   - `aggregateGroupScores(supabase, stageGroupId)` — Idempotent recalculation
   - `applyTieBreakers(teams)` — Deterministic sort
   - `detectCutoffTies(ranked, cutoff)` — Find unresolvable ties
   - `determineQualification(supabase, stageGroupId, qualifyCount, adminId?)` — Full qualification run
   - `validateStageTransition(from, to)` — State machine validation
   - `calculateCarryForwardPoints(supabase, stageGroupTeams)` — Points for next stage
3. Each function should be independently testable

**Testing:**
- Unit tests for `applyTieBreakers`, `detectCutoffTies`, `validateStageTransition` (pure functions)
- Integration test for `aggregateGroupScores` and `determineQualification` (require Supabase)

**Acceptance Criteria:**
- All pure functions have unit tests passing
- `aggregateGroupScores` produces correct results for a sample group
- `determineQualification` correctly marks top N teams
- Tiebreaker cascade resolves to level 4 before flagging

**Risk:** MEDIUM — Core business logic; must be thoroughly tested.

---

#### QUAL-ENGINE-002 — Create audit-log.ts

**Objective:** Reusable audit logging utility.

**Files:**
- NEW: `lib/audit-log.ts`

**Dependencies:** QUAL-DB-001

**Implementation:**
1. Create `logAuditEvent(params)` function per API design doc
2. Fire-and-forget pattern (non-blocking, never fails parent operation)
3. Uses `createServiceClient()` for writes

**Testing:**
- Verify audit entries appear in `audit_logs` table after various operations
- Verify function gracefully handles DB write failures (logs error, doesn't throw)

**Acceptance Criteria:**
- Calling `logAuditEvent` inserts a row in `audit_logs`
- If Supabase insert fails, error is logged but no exception propagates

**Risk:** LOW

---

### Phase 3: Backend Integration

#### QUAL-BACKEND-001 — Add aggregation hook to score save

**Objective:** Automatically recalculate group standings when match scores are saved.

**Files:**
- MODIFY: `app/actions/v2-admin.ts` — Add aggregation call after score save

**Dependencies:** QUAL-ENGINE-001

**Implementation:**
1. Find the score save function in `v2-admin.ts`
2. After successful save of `match_results`, check if the match has a `stage_group_id`
3. If yes, call `aggregateGroupScores(supabase, match.stage_group_id)`
4. Add audit log entry for score save

**API Changes:** None (existing server action, internal behavior change)

**Testing:**
- Save scores for a match in a multi-stage tournament
- Verify `stage_group_teams.total_points` and related columns are updated
- Verify aggregation is idempotent (save same scores twice, values don't double)

**Acceptance Criteria:**
- After saving match scores, group standings auto-update
- `total_points`, `total_kills`, `wwcd_count`, `best_match_score`, `matches_played` are correct
- Audit log entry created

**Risk:** MEDIUM — Modifying core scoring flow. Must verify backward compatibility.

---

#### QUAL-BACKEND-002 — Add state machine to stage status changes

**Objective:** Enforce valid stage status transitions.

**Files:**
- MODIFY: `app/actions/stage-actions.ts` — `updateStageStatus`

**Dependencies:** QUAL-ENGINE-001

**Implementation:**
1. Before updating status, call `validateStageTransition(currentStatus, newStatus)`
2. If invalid, throw descriptive error
3. Add guard: `completed → ongoing` requires superadmin
4. Add guard: `ongoing → completed` requires ≥ 1 match with results
5. Add audit log entry for every status change

**Testing:**
- Attempt all valid transitions → succeed
- Attempt all invalid transitions → fail with correct error
- Attempt reopen as tournament_admin → fail
- Attempt reopen as superadmin → succeed

**Acceptance Criteria:**
- Invalid transitions throw errors
- Reopen requires superadmin
- All transitions audit logged

**Risk:** LOW — Adding validation to existing function.

---

#### QUAL-BACKEND-003 — Implement points carry-forward

**Objective:** When a stage has `points_carry_forward = true`, promoted teams enter next stage with their accumulated points.

**Files:**
- MODIFY: `app/actions/stage-actions.ts` — `promoteQualifiedTeamsToNextStage`

**Dependencies:** QUAL-ENGINE-001

**Implementation:**
1. Before creating next-stage `stage_group_teams` entries, check `currentStage.points_carry_forward`
2. If true, fetch each team's `total_points` and `total_kills` from current stage
3. Insert into next stage with those values as starting points
4. If false, insert with `total_points = 0, total_kills = 0` (existing behavior)

**Testing:**
- Enable carry-forward on a stage, complete it, verify next stage teams have carried-over points
- Disable carry-forward, verify next stage teams start at 0

**Acceptance Criteria:**
- Carry-forward correctly transfers points when enabled
- No effect when disabled

**Risk:** LOW

---

#### QUAL-BACKEND-004 — Add group draw preview mode

**Objective:** Allow admin to preview group assignments before committing.

**Files:**
- MODIFY: `app/actions/stage-actions.ts` — `generateStageGroups`
- NEW: Server action `previewGroupDraw`

**Dependencies:** None (extends existing)

**Implementation:**
1. Add `previewOnly?: boolean` parameter to `generateStageGroups`
2. When `previewOnly = true`: calculate distribution, return without inserting
3. Create new action `previewGroupDraw(stageId, tournamentId)` that calls with `previewOnly: true`

**Testing:**
- Call preview → verify no DB changes, correct distribution returned
- Call without preview → verify DB changes committed

**Acceptance Criteria:**
- Preview returns group assignments without committing to database

**Risk:** LOW

---

#### QUAL-BACKEND-005 — Add advancement preview

**Objective:** Allow admin to preview which teams will qualify before completing a stage.

**Files:**
- NEW action in `app/actions/stage-actions.ts` — `previewAdvancement`

**Dependencies:** QUAL-ENGINE-001

**Implementation:**
1. Create `previewAdvancement(stageId, tournamentId)` server action
2. For each group in the stage:
   - Run `aggregateGroupScores` (fresh data)
   - Apply `applyTieBreakers`
   - Mark cutoff based on `qualify_count`
   - Detect ties at cutoff
3. Return preview data without modifying any `is_qualified` values

**Testing:**
- Call preview → verify correct rankings and cutoff shown
- Verify no DB state changes

**Acceptance Criteria:**
- Preview shows accurate advancement prediction without modifying data

**Risk:** LOW

---

#### QUAL-BACKEND-006 — Add audit logging to all existing admin actions

**Objective:** Instrument all admin mutations with audit trail.

**Files:**
- MODIFY: `app/actions/stage-actions.ts` — All functions
- MODIFY: `app/actions/v2-admin.ts` — Key functions (disqualify, reinstate, delete scores)

**Dependencies:** QUAL-ENGINE-002

**Implementation:**
1. Add `logAuditEvent` call to every server action that mutates data
2. Capture `previousState` by fetching entity before mutation
3. Capture `newState` from mutation result
4. Include `tournamentId` for filtering

**Functions to instrument:**
- `addTournamentStage`, `updateTournamentStage`, `deleteTournamentStage`
- `updateStageStatus`, `generateStageGroups`
- `setTeamQualification`, `autoQualifyStageTeams`, `autoQualifySingleGroup`
- `moveTeamBetweenGroups`, `promoteQualifiedTeamsToNextStage`
- Score save, team disqualify/reinstate

**Testing:**
- Perform each action → verify audit log entry created

**Acceptance Criteria:**
- Every admin mutation creates an audit log entry

**Risk:** LOW — Non-blocking fire-and-forget.

---

#### QUAL-BACKEND-007 — Stop overwriting tournament_teams.room_slot during group draw

**Objective:** Preserve original registration room_slot; use stage_group_teams.seed for stage-specific seeding.

**Files:**
- MODIFY: `app/actions/stage-actions.ts` — `generateStageGroups` and `promoteQualifiedTeamsToNextStage`

**Dependencies:** None

**Implementation:**
1. Remove the loop that syncs `room_slot` on `tournament_teams` from `generateStageGroups`
2. Remove the same from `promoteQualifiedTeamsToNextStage`
3. Anywhere that reads room_slot for stage context, use `stage_group_teams.seed` instead

**Testing:**
- Generate groups → verify `tournament_teams.room_slot` unchanged
- Verify `stage_group_teams.seed` has correct values

**Acceptance Criteria:**
- `tournament_teams.room_slot` preserved as original registration order
- Group draw only writes to `stage_group_teams.seed`

**Risk:** MEDIUM — Must verify all consumers of `room_slot` still work correctly.

---

### Phase 4: Admin Frontend

#### QUAL-UI-001 — Create qualifier pipeline manager page

**Objective:** Dedicated admin page for managing the qualifier lifecycle.

**Files:**
- NEW: `app/admin/tournaments/[id]/qualifier/page.tsx` (RSC)
- NEW: `app/admin/tournaments/[id]/qualifier/stage-pipeline-editor.tsx` (Client)

**Dependencies:** QUAL-BACKEND-002, QUAL-BACKEND-004

**Implementation:**
1. RSC page loads all stages, groups, and team counts
2. Client component renders visual pipeline with stage cards
3. Each stage card shows: name, type, status, group count, team count
4. Add/edit/delete stages inline
5. Visual connectors between stages showing team flow
6. Status controls: Draw Groups → Confirm → Complete

**UI Changes:** New page at `/admin/tournaments/[id]/qualifier`

**Acceptance Criteria:**
- Pipeline editor renders all stages correctly
- Admin can create, edit, delete, and reorder stages
- Stage status controls enforce state machine

**Risk:** MEDIUM — Complex client component with multiple interactions.

---

#### QUAL-UI-002 — Create group draw preview modal

**Objective:** Preview and approve group assignments.

**Files:**
- NEW: `app/admin/tournaments/[id]/qualifier/group-draw-preview.tsx`

**Dependencies:** QUAL-BACKEND-004

**Implementation:**
1. Modal triggered by "Draw Groups" button on a pending stage
2. Calls `previewGroupDraw` server action
3. Displays proposed groups in columns with team names
4. Approve / Redo / Cancel buttons
5. On approve: calls `generateStageGroups` without preview flag

**Acceptance Criteria:**
- Preview shows correct team distribution
- Approve commits the draw
- Redo generates a new random distribution

**Risk:** LOW

---

#### QUAL-UI-003 — Create advancement preview panel

**Objective:** Show admin which teams will qualify before completing a stage.

**Files:**
- NEW: `app/admin/tournaments/[id]/qualifier/advancement-preview.tsx`

**Dependencies:** QUAL-BACKEND-005

**Implementation:**
1. Panel shown when admin clicks "Complete Stage" on an ongoing stage
2. Calls `previewAdvancement` server action
3. Displays ranked standings per group with cutoff line highlighted
4. Shows tiebreaker warnings if any
5. "Confirm & Complete" / "Cancel" buttons
6. On confirm: calls `updateStageStatus(stageId, 'completed')`

**Acceptance Criteria:**
- Preview shows accurate rankings and cutoff
- Tie warnings displayed with explanation
- Confirmation triggers stage completion

**Risk:** LOW

---

#### QUAL-UI-004 — Create audit log viewer

**Objective:** Searchable admin log of all qualifier actions.

**Files:**
- NEW: `app/admin/tournaments/[id]/qualifier/audit-log-viewer.tsx`

**Dependencies:** QUAL-ENGINE-002, QUAL-BACKEND-006

**Implementation:**
1. Client component with filters: action type, date range, actor
2. Paginated table (50 per page)
3. Expandable rows showing before/after state diff
4. Calls `getAuditLogs` server action

**Acceptance Criteria:**
- Audit events display correctly
- Filters work
- Pagination works
- State diffs are readable

**Risk:** LOW

---

### Phase 5: Public Experience

#### QUAL-UI-005 — Qualification badge component

**Objective:** Reusable badge showing team qualification status.

**Files:**
- NEW: `components/tournaments/qualification-badge.tsx`

**Dependencies:** None

**Implementation:**
1. Props: `rank`, `cutoff`, `isQualified`, `isDisqualified`, `isWildcard`, `compact`
2. Visual states: QUALIFIED (green), ON THE BUBBLE (amber), ELIMINATED (red), DQ (red strikethrough), WILDCARD (purple), PENDING (gray)

**Acceptance Criteria:**
- All visual states render correctly
- Compact mode for table cells
- Accessible (aria-label, color + text)

**Risk:** LOW

---

#### QUAL-UI-006 — Integrate qualification badges into group standings

**Objective:** Show qualification status on the public group standings page.

**Files:**
- MODIFY: `app/tournaments/[slug]/groups/[groupId]/page.tsx`

**Dependencies:** QUAL-UI-005

**Implementation:**
1. Import `<QualificationBadge />`
2. Add badge next to each team name in the standings table
3. Pass `rank`, `cutoff`, `isQualified`, `isDisqualified`, `isWildcard`

**Acceptance Criteria:**
- Badges display correctly for all teams in a group
- "On the bubble" shown for teams near cutoff

**Risk:** LOW

---

#### QUAL-UI-007 — Leaderboard group filter tabs

**Objective:** Allow spectators to filter leaderboard by group.

**Files:**
- MODIFY: `app/tournaments/[slug]/leaderboard/leaderboard-view.tsx`

**Dependencies:** None

**Implementation:**
1. Add tab bar: [Overall] [Group A] [Group B] ...
2. When a group tab is selected, filter standings to that group's teams only
3. Group names sourced from `stage_groups` for the selected stage

**Acceptance Criteria:**
- Tabs render for all groups in the active stage
- Filtering correctly shows only that group's teams
- "Overall" shows all teams across groups

**Risk:** LOW

---

#### QUAL-UI-008 — Stage progress timeline component

**Objective:** Visual indicator of tournament progress through stages.

**Files:**
- NEW: `components/tournaments/stage-progress-timeline.tsx`
- MODIFY: `app/tournaments/[slug]/page.tsx` — Add timeline

**Dependencies:** None

**Implementation:**
1. Horizontal timeline with stage nodes
2. Completed stages: green checkmark
3. Active stage: pulsing blue dot
4. Upcoming stages: gray circle
5. Responsive: horizontal scroll on mobile

**Acceptance Criteria:**
- Timeline reflects actual stage statuses
- Active stage clearly highlighted

**Risk:** LOW

---

#### QUAL-UI-009 — Enhanced bracket view with advancement highlighting

**Objective:** Show advancement paths in the bracket diagram.

**Files:**
- MODIFY: `components/tournaments/tournament-bracket-view.tsx`

**Dependencies:** QUAL-UI-005

**Implementation:**
1. Completed stages get green glow border
2. Qualified teams within completed stages show green indicator
3. Connector lines between stages show green for advancement path
4. Active stage gets pulsing border

**Acceptance Criteria:**
- Bracket visually communicates which teams have advanced
- Active stage is clearly identifiable

**Risk:** LOW

---

### Phase 6: Testing & Hardening

#### QUAL-TEST-001 — Unit tests for qualifier engine

**Files:**
- NEW: `__tests__/qualifier-engine.test.ts`

**Dependencies:** QUAL-ENGINE-001

**Implementation:**
1. Set up Vitest
2. Write all unit tests from testing strategy doc (section 3)
3. Cover: tiebreakers, state machine, cutoff detection, qualification

**Acceptance Criteria:**
- All tests pass
- ≥ 95% code coverage on `qualifier-engine.ts`

---

#### QUAL-TEST-002 — Integration tests for full lifecycle

**Files:**
- NEW: `__tests__/qualifier-lifecycle.test.ts`

**Dependencies:** All engine + backend tasks

**Implementation:**
1. Test full lifecycle: define stages → draw groups → score → complete → promote
2. Test edge cases: DQ during qualifier, wildcard, carry-forward

**Acceptance Criteria:**
- Full lifecycle test passes end-to-end

---

#### QUAL-TEST-003 — Manual testing checklist execution

**Dependencies:** All UI tasks

**Implementation:**
1. Execute manual test checklist from testing strategy doc (section 9)
2. Document any bugs found
3. Fix critical bugs

---

---

## Part D: Task Dependency Graph

```mermaid
flowchart TD
    DB001["QUAL-DB-001<br/>Migration"] --> DB002["QUAL-DB-002<br/>Schema File"]
    DB001 --> ENG001["QUAL-ENGINE-001<br/>Qualifier Engine"]
    DB001 --> ENG002["QUAL-ENGINE-002<br/>Audit Log"]
    
    ENG001 --> BE001["QUAL-BACKEND-001<br/>Score Aggregation Hook"]
    ENG001 --> BE002["QUAL-BACKEND-002<br/>State Machine"]
    ENG001 --> BE003["QUAL-BACKEND-003<br/>Carry-Forward"]
    ENG001 --> BE005["QUAL-BACKEND-005<br/>Advancement Preview"]
    ENG002 --> BE006["QUAL-BACKEND-006<br/>Audit All Actions"]
    
    BE002 --> UI001["QUAL-UI-001<br/>Pipeline Editor"]
    BE001 --> UI001
    
    BE005 --> UI003["QUAL-UI-003<br/>Advancement Preview"]
    ENG002 --> UI004["QUAL-UI-004<br/>Audit Log Viewer"]
    
    UI005["QUAL-UI-005<br/>Qualification Badge"] --> UI006["QUAL-UI-006<br/>Badge in Standings"]
    UI005 --> UI009["QUAL-UI-009<br/>Bracket Highlight"]
    
    BE004["QUAL-BACKEND-004<br/>Draw Preview"] --> UI002["QUAL-UI-002<br/>Draw Preview Modal"]
    
    ENG001 --> TEST001["QUAL-TEST-001<br/>Unit Tests"]
    BE001 --> TEST002["QUAL-TEST-002<br/>Integration Tests"]
    
    UI001 --> TEST003["QUAL-TEST-003<br/>Manual Testing"]
    UI003 --> TEST003
    UI006 --> TEST003
    
    BE007["QUAL-BACKEND-007<br/>Fix room_slot"] -.-> UI001

    style DB001 fill:#4ade80,color:#000
    style ENG001 fill:#60a5fa,color:#000
    style ENG002 fill:#60a5fa,color:#000
    style BE001 fill:#f59e0b,color:#000
    style UI001 fill:#c084fc,color:#000
    style TEST001 fill:#f87171,color:#000
```

---

## Part E: Execution Priority

| Priority | Task ID | Effort | Impact |
|----------|---------|--------|--------|
| 🔴 P0 | QUAL-DB-001 | 1 hour | Foundation for everything |
| 🔴 P0 | QUAL-ENGINE-001 | 4 hours | Core business logic |
| 🔴 P0 | QUAL-ENGINE-002 | 1 hour | Audit trail foundation |
| 🔴 P0 | QUAL-BACKEND-001 | 2 hours | Critical: auto score aggregation |
| 🟡 P1 | QUAL-BACKEND-002 | 1 hour | State machine protection |
| 🟡 P1 | QUAL-BACKEND-003 | 1 hour | Carry-forward implementation |
| 🟡 P1 | QUAL-BACKEND-004 | 1 hour | Preview before commit |
| 🟡 P1 | QUAL-BACKEND-005 | 2 hours | Advancement preview |
| 🟡 P1 | QUAL-BACKEND-006 | 2 hours | Full audit instrumentation |
| 🟡 P1 | QUAL-BACKEND-007 | 1 hour | Fix room_slot bug |
| 🟡 P1 | QUAL-UI-001 | 6 hours | Admin pipeline editor |
| 🟡 P1 | QUAL-UI-002 | 3 hours | Draw preview modal |
| 🟡 P1 | QUAL-UI-003 | 3 hours | Advancement preview |
| 🟢 P2 | QUAL-UI-004 | 3 hours | Audit log viewer |
| 🟢 P2 | QUAL-UI-005 | 1 hour | Qualification badge |
| 🟢 P2 | QUAL-UI-006 | 1 hour | Badge integration |
| 🟢 P2 | QUAL-UI-007 | 2 hours | Leaderboard tabs |
| 🟢 P2 | QUAL-UI-008 | 2 hours | Stage timeline |
| 🟢 P2 | QUAL-UI-009 | 2 hours | Bracket highlighting |
| 🟢 P2 | QUAL-DB-002 | 30 min | Schema file cleanup |
| 🔵 P3 | QUAL-TEST-001 | 3 hours | Unit tests |
| 🔵 P3 | QUAL-TEST-002 | 3 hours | Integration tests |
| 🔵 P3 | QUAL-TEST-003 | 2 hours | Manual testing |

**Total estimated effort: ~45 hours** (2-3 weeks at realistic pace)

---

## Part F: Summary

This architecture delivers a **complete, production-ready qualifier system** for the SkullBreaker Esports platform by:

1. **Fixing the critical gap:** Automated score aggregation (currently manual/missing)
2. **Adding data integrity:** Idempotent scoring, deterministic tiebreakers, qualification snapshots
3. **Adding accountability:** Audit trail for every admin action
4. **Adding safety:** State machine validation, stage locks, preview-before-commit
5. **Improving UX:** Admin pipeline editor, group draw preview, advancement preview
6. **Improving public experience:** Qualification badges, group tabs, progress timeline

All changes are **backward compatible** with existing tournaments. No existing features are removed or broken. The architecture leverages the existing Next.js + Supabase stack with zero new infrastructure dependencies.
