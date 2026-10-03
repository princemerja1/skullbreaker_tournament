# CURRENT VS TARGET ADMIN FLOW: SYSTEM COMPATIBILITY MAP
## Agent 11: Existing System Compatibility Specialist

---

## 1. Inventory & Disposition Matrix

| Component / Function | Location in Codebase | Current Behavior | Classification | Target Action |
|---|---|---|:---:|---|
| **Qualifier Pipeline Hub** | `/admin/tournaments/[id]/qualifier/page.tsx` | Dedicated page with stage editor & audit log. | **KEEP & EXPAND** | Serve as primary command cockpit. Add State Guidance Banner. |
| **Legacy Stages Tab** | `components/admin/stages-pipeline-admin.tsx` | Duplicates stage list and draw buttons inside main admin tab. | **MODIFY** | Simplify into an executive summary link pointing to `/qualifier`. |
| **Group Draw Preview** | `group-draw-preview.tsx` | Shows proposed group rosters before committing. | **KEEP** | Already functional. Add drag-and-drop manual group swapping. |
| **Advancement Preview** | `advancement-preview.tsx` | Previews qualified teams, carry-forward, and cutoff ties. | **KEEP** | Already functional. Verified against `lib/qualifier-engine.ts`. |
| **Score Aggregator** | `lib/qualifier-engine.ts:aggregateGroupScores` | Idempotent recalculation from completed match results. | **KEEP** | Rock solid. Hooked into `v2-admin.ts:bulkSubmitMatchScores`. |
| **Deterministic Tiebreakers** | `lib/qualifier-engine.ts:applyTieBreakers` | 5-level tiebreaker cascade (Points, Kills, WWCD, Best Match). | **KEEP** | Covered by 14 unit tests. |
| **Score Entry Console** | `score-form.tsx` / `v2-admin.ts` | Form for entering placement, kills, and player kills. | **MODIFY** | Optimize with sanity checks (no duplicate placement, max lobby kills). |
| **Audit Log Viewer** | `audit-log-viewer.tsx` | Searchable & filterable table of admin actions. | **KEEP** | Fully working with server-side pagination. |
| **room_slot Seeding** | `app/actions/stage-actions.ts` | Draw previously overwrote registration `room_slot`. | **KEEP FIXED** | Fixed to use `stage_group_teams.seed` exclusively. |

---

## 2. Transition Plan: Preserving Existing Production Data

1. **Zero Database Migrations Required for Master Flow:**
   - The tables `audit_logs`, `qualification_snapshots`, and columns `stage_group_teams.wwcd_count`, `best_match_score`, `matches_played` are already applied in migration `20261001000000_qualifier_system_enhancements.sql`.
2. **Zero Breaking Changes for Non-Qualifier Tournaments:**
   - Single-stage tournaments (`is_multi_stage = false`) continue to function without any interference. Matches, teams, and prizes remain completely untouched.
3. **Harmonizing Navigation:**
   - When an admin views a multi-stage tournament in `/admin/tournaments/[id]`, the "Stages" tab prominently presents the Qualifier Management workspace with a direct link.
