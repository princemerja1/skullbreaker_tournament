# 01 — Requirements Analysis
## Agent 1: Requirements Analyst

---

## 1. Existing Functionality Inventory

### What Already Exists (KEEP / EXTEND)

| Area | Status | Key Files | Classification |
|------|--------|-----------|----------------|
| Multi-stage pipeline (tournament_stages, stage_groups, stage_group_teams) | ✅ Working | `schema.sql`, `stage-actions.ts` | **EXTEND** |
| Auto-generate stage pipeline from team count | ✅ Working | `tournament-templates.ts`, `stage-actions.ts:autoDefineStagesAction` | **KEEP** |
| Group draw with random/serpentine/manual seeding | ✅ Working | `stage-actions.ts:generateStageGroups` | **KEEP** |
| Qualification cutoff line (Top N per group) | ✅ Working | `stage-actions.ts:autoQualifyStageTeams` | **EXTEND** |
| Auto-promote qualified teams to next stage | ✅ Working | `stage-actions.ts:promoteQualifiedTeamsToNextStage` | **EXTEND** |
| Manual qualification overrides (is_qualified, is_wildcard) | ✅ Working | `stage-actions.ts:setTeamQualification` | **KEEP** |
| Move team between groups | ✅ Working | `stage-actions.ts:moveTeamBetweenGroups` | **KEEP** |
| Bracket & pipeline visualizer (public) | ✅ Working | `tournament-bracket-view.tsx`, `stage-pipeline.tsx` | **EXTEND** |
| Group standings page with qualification cutoff | ✅ Working | `groups/[groupId]/page.tsx` | **EXTEND** |
| Leaderboard with qualify line & stage filter | ✅ Working | `leaderboard-view.tsx` | **EXTEND** |
| Team disqualification/reinstatement system | ✅ Working | `tournament-teams-tab.tsx`, `schema.sql` | **KEEP** |
| Banned entities system (user, whatsapp, IGN, team name) | ✅ Working | `registration.ts:validateRegistrationAgainstBans` | **KEEP** |
| Match scoring with kill points + placement points + penalties | ✅ Working | `score-form.tsx`, `match_results` table | **KEEP** |
| Admin role-based access (superadmin, tournament_admin, content_manager) | ✅ Working | `admin-guard.ts`, `admin_roles` table | **EXTEND** |
| Rate limiting (IP-based, in-memory) | ✅ Working | `rate-limit.ts` | **EXTEND** |
| Registration with payment verification | ✅ Working | `registration.ts`, `/api/register` | **KEEP** |
| Tournament templates (built-in + custom) | ✅ Working | `tournament-templates.ts`, `tournament_templates` table | **KEEP** |
| WhatsApp message generator with qualifier scope | ✅ Working | `message-generator.tsx` | **KEEP** |
| Supabase Auth (JWT cookies, SSR) | ✅ Working | `lib/supabase/`, `auth-actions.ts` | **KEEP** |
| RLS policies (read-public, write-service) | ✅ Working | `enable_rls_all_tables.sql` | **EXTEND** |
| Vercel deployment + Cloudflare DNS | ✅ Working | `.vercel/`, `cloudflare/` | **KEEP** |

---

## 2. Identified Missing Requirements

### 2A. Critical Missing — Stage Lifecycle & Automation

| ID | Missing Requirement | Priority |
|----|---------------------|----------|
| MR-01 | **No audit log for any admin action** — stage transitions, qualification changes, score edits, disqualifications leave no trail. | 🔴 Critical |
| MR-02 | **No tie-breaker engine** — autoQualify sorts by total_points then total_kills but has no fallback beyond that (WWCD count, head-to-head, highest single-match). | 🔴 Critical |
| MR-03 | **No points carry-forward implementation** — `points_carry_forward` column exists but `promoteQualifiedTeamsToNextStage` always resets `total_points: 0`. | 🟡 High |
| MR-04 | **No score aggregation sync** — `stage_group_teams.total_points` and `total_kills` are never auto-updated when `match_results` are saved via score form. Admin must manually track. | 🔴 Critical |
| MR-05 | **No stage-level point system override** — `tournament_stages.point_system` column exists but scoring always uses the tournament-level `point_system`. | 🟡 High |
| MR-06 | **No explicit state machine** for stage status transitions — admin can set any status to any other status without validation. | 🟡 High |
| MR-07 | **No "group draw" confirmation step** — `generateStageGroups` immediately moves to "ongoing" without letting admin review. | 🟢 Medium |
| MR-08 | **No concurrent modification protection** — two admins can simultaneously trigger `generateStageGroups` or `promoteQualifiedTeams` with no locking. | 🔴 Critical |
| MR-09 | **No rollback mechanism** — if stage promotion fails halfway, groups may be partially populated. | 🟡 High |

### 2B. Missing — Admin Dashboard for Qualifier Management

| ID | Missing Requirement | Priority |
|----|---------------------|----------|
| MR-10 | **No dedicated Stage Pipeline Manager UI** in admin — stages are created/managed via scattered form fields, not a visual flow editor. | 🔴 Critical |
| MR-11 | **No visual group draw preview** — admin cannot see proposed group assignments before committing. | 🟡 High |
| MR-12 | **No admin dashboard analytics for qualifier** — no visibility into completion rate, average scores, group balance, advancement statistics. | 🟢 Medium |
| MR-13 | **No "advancement preview" UI** — admin cannot preview which teams will advance before triggering promotion. | 🟡 High |

### 2C. Missing — Public Experience

| ID | Missing Requirement | Priority |
|----|---------------------|----------|
| MR-14 | **No team-specific advancement status badges** — teams cannot see if they are QUALIFIED / ON THE BUBBLE / ELIMINATED in real-time. | 🟡 High |
| MR-15 | **No multi-group leaderboard tabs** on the public leaderboard page — spectators cannot toggle between groups. | 🟡 High |
| MR-16 | **No tournament timeline/progress indicator** — participants don't know which stage is active/completed. | 🟢 Medium |
| MR-17 | **No captain notification on qualification status change** — no automated message when a team advances or is eliminated. | 🟡 High |

### 2D. Missing — Data Integrity & Security

| ID | Missing Requirement | Priority |
|----|---------------------|----------|
| MR-18 | **No idempotency guards on score aggregation** — saving scores twice could double-count points. | 🔴 Critical |
| MR-19 | **No validation that match belongs to correct stage/group** before scoring. | 🟡 High |
| MR-20 | **No immutability on completed stages** — admin can modify scores and groups on completed stages without warning. | 🟡 High |
| MR-21 | **In-memory rate limiter resets on every serverless cold start** (Vercel). | 🟡 High |

---

## 3. Contradictions Detected

| ID | Contradiction | Resolution |
|----|---------------|------------|
| CTR-01 | `sp_schema.sql` is outdated — doesn't include multi-stage tables, disqualification columns, or match penalties. It's a legacy snapshot. | **Recommendation**: Delete `sp_schema.sql`, use `schema.sql` as single source of truth. |
| CTR-02 | `tournament_teams.room_slot` is overwritten by every `generateStageGroups` call, losing the original registration slot assignment across stages. | **Recommendation**: `room_slot` on `tournament_teams` should remain as the original registration slot. Stage-specific seeding should only live in `stage_group_teams.seed`. |
| CTR-03 | Stage status can go directly from `pending` → `completed` skipping `group_draw` and `ongoing` — the status check constraint allows it but business logic shouldn't. | **Recommendation**: Enforce state machine transitions server-side. |
| CTR-04 | `README.md` still references legacy `/secret-admin`, Razorpay (not PhonePe), and single-tournament architecture. | **Recommendation**: Update README to reflect current multi-tournament, Supabase Auth admin, and PhonePe payment architecture. |

---

## 4. Engineering Assumptions

| ID | Assumption | Rationale |
|----|------------|-----------|
| ASM-01 | **This is a Battle Royale esports qualifier system (BGMI/Free Fire), NOT an online quiz/test system.** Qualification is determined by in-game match performance (kills + placement), not by answering questions. | The entire codebase, scoring system, match_results schema, and point_system JSONB are all designed for BR esports scoring. The user's previous prompt identified this project as a "SkullBreaker Esports Platform". |
| ASM-02 | **"Attempt" = a match played within a stage group**, not a quiz attempt. A team's "attempts" are their match appearances within a qualifier stage. | Follows from ASM-01. The existing `tournament_matches` → `match_results` pipeline is the attempt mechanism. |
| ASM-03 | **"Question/Test Flow" does not apply** to this esports qualifier. If the user wants a quiz-based pre-qualification gate, it would be a separate feature on top of the match-based system. | The entire data model has zero concept of questions, answers, or quiz attempts. |
| ASM-04 | Scale target: **up to 500 concurrent teams per tournament, ~50 concurrent admin users, ~2000 spectators reading leaderboards.** | Typical Indian esports community tournament scale. Supabase free/pro tier handles this. |
| ASM-05 | **All admin operations use the Supabase service_role key** and are authorized via `requirePlatformAdmin()`. Public reads use the anon key with RLS. | Established pattern throughout the codebase. |
| ASM-06 | **Single-organizer platform** for SkullBreaker Esports (with multi-org infrastructure already partially built). The qualifier system should work for both platform-admin and org-admin contexts. | `org_admin.ts` and `org-guard.ts` exist, suggesting multi-org is in progress. |

---

## 5. Requirements Specification

### R-CORE: Core Qualifier Lifecycle

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-CORE-01 | Stage lifecycle must follow a strict state machine: `PENDING → GROUP_DRAW → ONGOING → COMPLETED` | Invalid transitions return error; transitions logged in audit table |
| R-CORE-02 | When a match's scores are saved/updated, the affected `stage_group_teams.total_points` and `total_kills` must be automatically recalculated from `match_results` | After any score save, group standings are provably consistent with match_results data |
| R-CORE-03 | Qualification determination must be triggered explicitly (admin click) or automatically (on stage completion) with deterministic tie-breaking | Two runs of the same qualification on the same data produce identical results |
| R-CORE-04 | Stage completion must auto-promote qualified teams to the next stage, respecting carry-forward settings | `points_carry_forward = true` → team enters next stage with their accumulated points from current stage |
| R-CORE-05 | All admin actions must be recorded in an audit log | Every mutation has: actor, action, timestamp, entity_type, entity_id, previous_state, new_state |

### R-TIEBREAK: Tie-Breaking

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-TIEBREAK-01 | Primary: Total Points DESC | — |
| R-TIEBREAK-02 | Secondary: Total Kills DESC | — |
| R-TIEBREAK-03 | Tertiary: Number of #1 placements (WWCD/Booyah count) DESC | Requires tracking per-match placement in aggregation |
| R-TIEBREAK-04 | Quaternary: Highest single-match total score DESC | — |
| R-TIEBREAK-05 | If still tied after all tiebreakers, admin manual override required | System flags tie for admin resolution |

### R-ADMIN: Admin Dashboard

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-ADMIN-01 | Visual stage pipeline editor with drag-and-drop reordering | Admin can create, edit, delete, reorder stages visually |
| R-ADMIN-02 | Group draw preview with approve/redo before commitment | Admin sees proposed groups, can regenerate before confirming |
| R-ADMIN-03 | Advancement preview showing exactly which teams will qualify | Before promoting, admin sees the ranked list with cutoff line |
| R-ADMIN-04 | Stage completion guard: prevent completion if no matches are scored | Cannot mark stage as completed if 0 match_results exist for that stage |
| R-ADMIN-05 | Completed stage immutability warning: editing scores on completed stages triggers recalculation confirmation | Admin gets warning + confirmation before modifying historical data |
| R-ADMIN-06 | Audit log viewer: searchable log of all admin actions | Filter by actor, action type, entity, time range |

### R-PUBLIC: Public Experience

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-PUBLIC-01 | Real-time qualification status badges per team: QUALIFIED (green), ON THE BUBBLE (amber), ELIMINATED (red) | Badge shown on group standings, leaderboard, bracket |
| R-PUBLIC-02 | Multi-group leaderboard tabs: Overall / Group A / Group B / ... | Spectators can switch between group views |
| R-PUBLIC-03 | Tournament progress timeline showing active stage | Visual indicator of which stage the tournament is in |
| R-PUBLIC-04 | Bracket view highlights advancement path when team qualifies | Qualified teams show green connector line to next stage |

### R-INTEGRITY: Data Integrity

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-INTEGRITY-01 | Score aggregation is idempotent: full recalculation from source match_results, not incremental | Calling aggregate 100 times yields same result as calling it once |
| R-INTEGRITY-02 | Match must be linked to correct stage_id and stage_group_id | Validation on match creation and score submission |
| R-INTEGRITY-03 | Qualification is deterministic and reproducible | Given same match_results, qualification output is identical |
| R-INTEGRITY-04 | Concurrent admin operations must not corrupt state | Database-level advisory locks or optimistic concurrency |

### R-NOTIFY: Notifications

| Req ID | Requirement | Acceptance Criteria |
|--------|-------------|---------------------|
| R-NOTIFY-01 | Automated qualification notification to team captain (WhatsApp template) | When team is marked qualified, captain gets notification |
| R-NOTIFY-02 | Automated elimination notification | When team is marked not qualified after stage completion |
| R-NOTIFY-03 | Group assignment notification with group name and match schedule | After group draw, captains notified of their group |

---

## 6. Out of Scope (Explicitly Deferred)

| Item | Reason |
|------|--------|
| Online quiz/test-based qualification | Not applicable to this esports platform (ASM-01) |
| Real-time WebSocket live score updates | Out of scope for this phase; can be added via Supabase Realtime later |
| Automated anti-cheat (replay analysis, device fingerprinting) | Listed in futuretasklist.md as future feature |
| Multi-organizer qualifier management | Org system exists but qualifier should first work for platform admins |
| SMS/WhatsApp automated dispatch | Listed in futuretasklist.md; qualifier system generates messages for manual copy |
