# IMPLEMENTATION GAP ANALYSIS: CURRENT SYSTEM VS MASTER WORKFLOW v2

---

## 1. Comprehensive Gap Matrix

| Master Workflow Requirement | Existing Implementation | Required Capability | Gap Classification | Action Needed |
|---|---|---|:---:|---|
| **Cockpit State & Next Action Engine** | Static UI; buttons active without dynamic priority. | Dynamic resolver deriving the exact next operational step and primary button. | **UI ONLY** | Implement `lib/cockpit-state-resolver.ts` and Next Action Banner. |
| **Exception Center** | Scattered error alerts; ties logged to console. | Centralized real-time banner detecting missing scores, cutoff ties, and illegal states. | **UI + BACKEND** | Create dynamic exception evaluation function and UI drawer component. |
| **Interactive Stage Rail** | Horizontal tabs in editor without per-stage metrics. | Visual stage nodes displaying match completion ($6/6$), team counts, and active state. | **UI ONLY** | Enhance `stage-pipeline-editor.tsx` Stage Rail. |
| **Unified Workspace (Scorekeeper in Qualifier)** | Scorekeeper located in separate matches tab. | Dedicated Scorekeeper tab inside `/qualifier` workspace for zero context switching. | **UI ONLY** | Embed keyboard-optimized Scorekeeper Console directly into qualifier page. |
| **Tiebreaker Resolution Modal** | Blocks advancement with warning; no in-app resolution tool. | Interactive modal providing Playoff Match, Cutoff Expansion, or Manual Override. | **UI + BACKEND** | Create `TiebreakerResolutionModal` and server action `resolveCutoffTieAction`. |
| **Cross-Stage Dependency Guards** | `validateStageTransition` checks stage locally. | Prevent Stage 2 start before Stage 1 completes; detect upstream reopening. | **BACKEND** | Add upstream stage status check in `updateStageStatus` and `generateStageGroups`. |
| **Concurrent Advancement Lock** | Server action executes standard SQL updates. | Atomic conditional update or Postgres advisory lock during promotion. | **BACKEND** | Add conditional SQL update `WHERE status = 'ongoing'` during promotion. |
| **DQ Immediate Standings Sync** | Sets `is_disqualified = true`. | Automatically invoke `aggregateGroupScores` upon team disqualification/reinstatement. | **BACKEND** | Hook score aggregation into `disqualifyTeam` and `reinstateTeam` in `v2-admin.ts`. |
| **Expected Matches Validation** | Verifies existing matches are completed. | Validates completed match count $\ge$ expected match count per group. | **DATABASE + BACKEND** | Add optional `matches_per_group` column to `tournament_stages` (default 3). |
| **Audit Log Diff Display** | JSON viewer in audit log modal. | Formatted human-readable before/after state diff. | **UI ONLY** | Enhance `audit-log-viewer.tsx` with formatted diff badges. |
