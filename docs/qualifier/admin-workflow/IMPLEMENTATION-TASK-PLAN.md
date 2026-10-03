# IMPLEMENTATION TASK PLAN: QUALIFIER ADMIN WORKFLOW v2
## Structured, Dependency-Ordered Engineering Tasks

---

### Task Roadmap Overview

```
[Phase 1: Backend Safety & Integrity]
  ├── ADMIN-001: Upstream Stage Dependency & Atomic Advancement Lock
  ├── ADMIN-002: Automatic Score Aggregation Hook on Team DQ / Reinstate
  └── ADMIN-003: Cutoff Tie Resolution Server Action

[Phase 2: Cockpit Intelligence & State Resolution]
  ├── ADMIN-004: Dynamic Cockpit State & Next Action Resolver
  └── ADMIN-005: Real-Time Exception Detection Engine

[Phase 3: Unified Qualifier Cockpit UI]
  ├── ADMIN-006: Operational Stage Rail with Real-Time Progress Metrics
  ├── ADMIN-007: Dynamic Next Action Guidance Banner
  ├── ADMIN-008: Real-Time Exception Center Drawer
  ├── ADMIN-009: Embedded Zero-Friction Scorekeeper Console
  └── ADMIN-010: Interactive Cutoff Tiebreaker Resolution Modal

[Phase 4: Verification & E2E Validation]
  └── ADMIN-011: Automated Concurrency & Lifecycle E2E Test Suite
```

---

## Detailed Task Breakdown

### ADMIN-001: Upstream Stage Dependency & Atomic Advancement Lock
* **Objective:** Prevent illegal states where Stage $K$ begins before Stage $K-1$ completes, and eliminate double-advancement race conditions using conditional SQL updates.
* **Dependencies:** None.
* **Files:**
  - `app/actions/stage-actions.ts`
  - `lib/qualifier-engine.ts`
* **Backend Changes:**
  - Add `checkUpstreamStagePrerequisites(stageId, tournamentId)` to verify previous stage status is `completed`.
  - Use conditional update `UPDATE tournament_stages SET status = 'completed' WHERE id = :id AND status = 'ongoing'` to guarantee atomic single-winner promotion.
* **Acceptance Criteria:**
  - Attempting to draw Stage 2 groups while Stage 1 is ongoing throws clear error.
  - Concurrent promotion calls safely resolve to 1 success and 1 harmless rejection.
* **Risk:** Low.

---

### ADMIN-002: Automatic Score Aggregation Hook on Team DQ / Reinstate
* **Objective:** Ensure disqualifying or reinstating a team immediately recalculates group standings and updates the qualification cutoff line without requiring manual intervention.
* **Dependencies:** None.
* **Files:**
  - `app/actions/v2-admin.ts`
* **Backend Changes:**
  - In `disqualifyTeam` and `reinstateTeam`, inspect if team is in an active `stage_group_teams` record; if found, immediately invoke `aggregateGroupScores(stage_group_id)` and log audit event.
* **Acceptance Criteria:**
  - Disqualifying team immediately moves them below the cutoff line in group standings.
* **Risk:** Low.

---

### ADMIN-003: Cutoff Tie Resolution Server Action
* **Objective:** Provide a formal, auditable server action to resolve Level 5 cutoff ties via Playoff Match, Cutoff Expansion, or Manual Override.
* **Dependencies:** None.
* **Files:**
  - `app/actions/stage-actions.ts`
  - `lib/qualifier-engine.ts`
* **Backend Changes:**
  - Create `resolveCutoffTieAction({ stageGroupId, advancingTeamId, tiebreakerMethod, auditReason })`.
  - Update `qualification_rank` and record audit log.
* **Acceptance Criteria:**
  - Resolving a tie clears the cutoff tie flag and unblocks the advancement button.
* **Risk:** Medium.

---

### ADMIN-004: Dynamic Cockpit State & Next Action Resolver
* **Objective:** Implement a pure deterministic state evaluation engine that inspects tournament stages, matches, and standings to calculate the single most urgent Next Action.
* **Dependencies:** None.
* **Files:**
  - NEW: `lib/cockpit-state-resolver.ts`
  - `types/qualifier.ts`
* **Backend Changes:**
  - Pure function `resolveCockpitState({ stages, matches, standings, exceptions })` returning:
    - `currentPhase`: e.g. `SETUP`, `DRAW`, `MATCHES_LIVE`, `STANDINGS_AUDIT`, `ADVANCEMENT_READY`, `COMPLETE`.
    - `nextAction`: `{ label, description, buttonText, actionType, urgency }`.
* **Acceptance Criteria:**
  - 100% test coverage for state resolution across all 14 workflow steps.
* **Risk:** Low.

---

### ADMIN-005: Real-Time Exception Detection Engine
* **Objective:** Automatically aggregate and classify all operational blockers (missing scores, cutoff ties, invalid stages, disqualified teams).
* **Dependencies:** ADMIN-004.
* **Files:**
  - `lib/qualifier-engine.ts`
* **Backend Changes:**
  - Export `detectStageExceptions(stage, matches, standings)` returning typed array of `StageException`.
* **Acceptance Criteria:**
  - Correctly catches missing scores, duplicate placements, and cutoff ties.
* **Risk:** Low.

---

### ADMIN-006: Operational Stage Rail with Real-Time Progress Metrics
* **Objective:** Upgrade the horizontal stage selector into an informative command rail showing match completion ($12/12$), group counts, and active status.
* **Dependencies:** ADMIN-004.
* **Files:**
  - `app/admin/tournaments/[id]/qualifier/stage-pipeline-editor.tsx`
* **Frontend Changes:**
  - Visual stage nodes with progress circles, badges, and contextual state indicators.
* **Acceptance Criteria:**
  - Clicking any stage switches the cockpit context without page reload.
* **Risk:** Low.

---

### ADMIN-007: Dynamic Next Action Guidance Banner
* **Objective:** Render the high-visibility guidance banner answering *"What should I do right now?"* at the top of the command deck.
* **Dependencies:** ADMIN-004, ADMIN-006.
* **Files:**
  - `app/admin/tournaments/[id]/qualifier/stage-pipeline-editor.tsx`
* **Frontend Changes:**
  - Prominent banner with primary action button executing the next required step.
* **Acceptance Criteria:**
  - Operator can follow the primary button through the entire tournament without guessing.
* **Risk:** Low.

---

### ADMIN-008: Real-Time Exception Center Drawer
* **Objective:** Collapsible/alert drawer rendering all active operational blockers with direct "Fix" shortcut buttons.
* **Dependencies:** ADMIN-005.
* **Files:**
  - NEW: `app/admin/tournaments/[id]/qualifier/exception-center.tsx`
* **Frontend Changes:**
  - Alert banner displaying exception count and clickable items that deep-link to the offending match or group.
* **Acceptance Criteria:**
  - Zero active exceptions displays a green "All Systems Nominal ✓" indicator.
* **Risk:** Low.

---

### ADMIN-009: Embedded Zero-Friction Scorekeeper Console
* **Objective:** Embed the match scorekeeper directly into the qualifier workspace as a dedicated tab to eliminate navigation friction.
* **Dependencies:** None.
* **Files:**
  - NEW: `app/admin/tournaments/[id]/qualifier/embedded-scorekeeper.tsx`
  - `app/admin/tournaments/[id]/qualifier/stage-pipeline-editor.tsx`
* **Frontend Changes:**
  - Fast keyboard grid with tab navigation, duplicate placement prevention, and live lobby kill count sanity checks.
* **Acceptance Criteria:**
  - 12 team scores can be submitted in $< 90$ seconds without leaving the qualifier screen.
* **Risk:** Medium.

---

### ADMIN-010: Interactive Cutoff Tiebreaker Resolution Modal
* **Objective:** UI modal allowing admins to resolve cutoff ties via Playoff Match, Cutoff Expansion, or Rulebook Override.
* **Dependencies:** ADMIN-003.
* **Files:**
  - NEW: `app/admin/tournaments/[id]/qualifier/tiebreaker-resolution-modal.tsx`
* **Frontend Changes:**
  - Interactive radio selector with team comparison card and mandatory audit comment input.
* **Acceptance Criteria:**
  - Confirming modal updates standings, clears tie warning, and unblocks advancement.
* **Risk:** Low.

---

### ADMIN-011: Automated Concurrency & Lifecycle E2E Test Suite
* **Objective:** Verify all 20 stress scenarios using Vitest integration and unit tests.
* **Dependencies:** ADMIN-001 through ADMIN-010.
* **Files:**
  - `__tests__/qualifier-workflow-v2.test.ts`
* **Acceptance Criteria:**
  - All unit tests pass; race conditions, tiebreaker resolutions, and state transitions verified clean.
* **Risk:** Low.
