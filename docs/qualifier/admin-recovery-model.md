# SAFETY, RECOVERY & FAILURE RESILIENCE MODEL
## Agent 7: Safety & Recovery Specialist

---

## 1. Adversarial Operator Scenarios ("What happens if the admin...")

| Trigger Scenario | Can It Happen? | System Behavior | Can It Be Reversed? | Audit Requirement |
|---|---|---|---|---|
| **Admin refreshes / closes browser during score entry** | Yes | Score form is client-side state until submitted. Unsubmitted inputs are lost; database remains uncorrupted. | Simply re-open and input scores. | None |
| **Admin clicks "Submit Scores" twice rapidly** | Yes | Backend handles submission idempotently. Scores upsert by `(match_id, team_id)`; aggregation recalculates cleanly from scratch. Zero double-counting. | N/A (Safe) | Single audit event logged. |
| **Admin enters wrong score (e.g. 15 kills instead of 5)** | Yes | Standings update immediately with the error. | **Yes.** Admin edits match score. Idempotent aggregator re-runs across all group matches, correcting standings. | Yes (`match_scores_updated` with diff). |
| **Admin discovers scoring error after Stage is COMPLETED** | Yes | Stage is locked. Standard score edit is disabled. | **Yes, but requires Superadmin.** Superadmin clicks "Reopen Stage for Emergency Correction". Stage status reverts to `ongoing`. Correction made and re-promoted. | High-priority audit alert (`stage_reopened_emergency`). |
| **Admin draws groups incorrectly / dislikes seed distribution** | Yes | Draw was in Preview Mode? Nothing in DB. Draw was Committed? Stage is in `group_draw` status. | **Yes.** Admin clicks "Re-Draw Groups" or manually drags teams between groups. | Yes (`groups_regenerated`). |
| **Admin deletes a match by mistake** | Yes | If match had scores, deleting it removes its score rows. | Admin must re-create match and re-score. Standings re-aggregate cleanly. | Yes (`match_deleted`). |
| **Team is disqualified mid-tournament (e.g. caught cheating)** | Yes | Admin sets `is_disqualified = true` on `tournament_teams`. | **Yes.** Level 0 tiebreaker immediately sinks DQ'd team to bottom rank. Cutoff line shifts up. | Yes (`team_disqualified` with reason). |
| **Admin accidentally clicks "Promote Teams"** | No (Prevented) | Advancement requires explicit `AdvancementPreviewModal` review, tiebreaker check, and two-step confirmation. | If confirmed: Superadmin can clear target stage groups and re-promote. | Yes (`stage_promotion_executed`). |
| **Internet connection drops during promotion server action** | Yes | Action runs server-side on Supabase/Vercel. It either commits all rows in transaction or rolls back. | If network drop interrupted client receipt, reload page to verify state. Re-running promotion is idempotent. | Yes |
| **Two admins work simultaneously on different matches** | Yes | Admin 1 scores Group A - Match 1. Admin 2 scores Group A - Match 2. Both trigger `aggregateGroupScores(group_a_id)`. | Idempotent recalculation from all completed matches guarantees eventual consistency. Final state is 100% correct. | Both actions logged. |

---

## 2. Emergency Recovery Protocols

### Protocol 1: The Standings Desynchronization Fix ("Recalculate Standings")
* **When to use:** An operator feels the points don't match the sum of match screenshots, or a manual match deletion occurred.
* **Mechanism:** 
  - Operator clicks the **"Recalculate Standings"** button on the stage group card.
  - Server invokes `aggregateGroupScores(stageGroupId)`.
  - Queries all completed matches for that group, sums placement points and kills, counts WWCDs, finds highest match score, and overwrites `stage_group_teams`.
  - Guarantees 100% accurate mathematical truth in $< 200$ms.

### Protocol 2: The Stage Reopen Protocol (Superadmin Only)
* **When to use:** A team was wrongfully disqualified, or a game publisher ruling overturned a match result after teams were already advanced to the next stage.
* **Procedure:**
  1. Only users with role `superadmin` can initiate.
  2. Superadmin navigates to the completed stage in `/admin/tournaments/[id]/qualifier`.
  3. Clicks **"Emergency Reopen Stage"**.
  4. System prompts a high-visibility modal:
     > ⚠️ **CRITICAL WARNING:** Reopening Stage 1 will unlock match scores and invalidate the qualification snapshot. Advancing again will overwrite Stage 2 groups.
  5. Superadmin types confirmation phrase: `"REOPEN STAGE 1"`.
  6. Backend verifies `requirePlatformAdmin(['superadmin'])`.
  7. Stage status transitions from `completed` ➔ `ongoing`.
  8. Corrections are entered.
  9. New qualification snapshot generated upon re-advancement.

### Protocol 3: Mid-Stage Team Replacement / Emergency Wildcard
* **When to use:** A qualified team forfeits 2 hours before Stage 2 starts.
* **Procedure:**
  1. Admin opens Stage 2 Roster tab.
  2. Marks forfeited team as `Withdrawn / Disqualified`.
  3. Clicks **"Promote Next Eligible Team"** (or **"Insert Wildcard Team"**).
  4. System prompts the top non-qualifying team from Stage 1 (Rank $N+1$).
  5. Admin approves; team is slotted into the vacated group.
  6. Audit log captures `roster_emergency_substitution`.
