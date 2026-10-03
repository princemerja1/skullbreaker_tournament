# SKULLBREAKER QUALIFIER — ADMIN WORKFLOW MASTER SPECIFICATION
## Authoritative Operational Standard for Tournament Administrators

---

## Executive Summary
This document serves as the **authoritative operational manual** for administrators running multi-stage esports qualifiers on the SkullBreaker platform (BGMI, Free Fire, and BR formats).

Following this standard ensures:
* **Zero Ambiguity:** The operator always knows the exact next action to take.
* **Zero Guesswork:** System states, locks, and permissions are transparent.
* **Deterministic Results:** Standings and tiebreakers resolve automatically without arbitrary decisions.
* **Complete Safety:** Critical mutations (group draws, promotions, score corrections) are protected by preview dry-runs, two-phase confirmations, and immutable audit logging.

---

## 1. High-Level Operational Architecture

The tournament progresses through 12 discrete operational steps:

```
[ STEP 0: Create Qualifier & Select Ruleset ]
                     │
                     ▼
[ STEP 1: Configure Stage Pipeline ]
                     │
                     ▼
[ STEP 2: Validate Configuration & Registration ]
                     │
                     ▼
[ STEP 3: Lock Registration & Finalize Roster ]
                     │
                     ▼
[ STEP 4: Team Assignment to Stage 1 ]
                     │
                     ▼
[ STEP 5: Group Draw & Seeding Verification ]
                     │
                     ▼
[ STEP 6: Match Generation & Room Dispatch ]
                     │
                     ▼
[ STEP 7: Live Match Execution & Scorekeeping ]
                     │
                     ▼
[ STEP 8: Result Verification & Sanity Checks ]
                     │
                     ▼
[ STEP 9: Live Standings Sync & Cutoff Monitoring ]
                     │
                     ▼
[ STEP 10: Stage Completion & Cutoff Tie Audit ]
                     │
                     ▼
[ STEP 11: Advancement Preview & Promotion Commit ]
                     │
                     ▼
[ REPEAT STEPS 5-11 FOR NEXT STAGE ➔ GRAND FINALS ]
```

---

## 2. Step-by-Step Operator Guide

---

### STEP 0 — CREATE QUALIFIER & CONFIGURE TOURNAMENT RULES

#### What the Admin Configures:
1. **Tournament Basics:**
   - Tournament Name (e.g. *"SkullBreaker Championship Season 4"*).
   - Game Engine: `BGMI` (16 teams per lobby) or `Free Fire` (12 teams per lobby).
   - Multi-Stage Switch: **Toggle ON (`is_multi_stage = true`)**.
2. **Scoring System Matrix:**
   - Default point matrix loaded automatically from game profile:
     - *Free Fire Standard:* 1st: 12 pts, 2nd: 9, 3rd: 8, 4th: 7, 5th: 6, 6th: 5, 7th: 4, 8th: 3, 9th: 2, 10th: 1, 11-12th: 0. Kill points = 1.
     - *BGMI / Krafton Standard:* 1st: 10 pts, 2nd: 6, 3rd: 5, 4th: 4, 5th: 3, 6th: 2, 7th: 1, 8-16th: 0. Kill points = 1.
3. **Registration Target:**
   - Maximum participating teams (e.g. 48, 64, 96, 128 teams).
   - Entry fee & payment gateway verification settings.

---

### STEP 1 — CONFIGURE STAGE PIPELINE

The admin navigates to `/admin/tournaments/[id]/qualifier`.

#### Two Configuration Paths:
* **Option A: Auto-Define Pipeline (Recommended):**
  - Click **"Auto-Generate Pipeline"**.
  - System inspects verified team count (e.g. 48 teams) and generates standard esports progression:
    - *Stage 1:* Round of 48 (4 groups of 12 ➔ Top 6 advance).
    - *Stage 2:* Semi-Finals (2 groups of 12 ➔ Top 6 advance).
    - *Stage 3:* Grand Finals (1 group of 12 ➔ Champion crowned).
* **Option B: Custom Stage Pipeline Editor:**
  - For each stage, the admin defines:
    - **Stage Order:** 1, 2, 3...
    - **Stage Name:** e.g. *"Quarter-Finals"*.
    - **Stage Type:** `qualifier`, `semi_final`, `final`, or `league`.
    - **Teams Per Group:** 12 (Free Fire) or 16 (BGMI).
    - **Qualify Count:** Number of teams advancing per group (e.g. 6).
    - **Seeding Method:** `random`, `serpentine`, or `manual`.
    - **Points Carry-Forward:** `OFF` (clean slate) or `ON` (points carry into next stage).

---

### STEP 2 — VALIDATE PIPELINE CONFIGURATION

Before registration closes and matches begin, the system runs an automated pre-flight mathematical audit.

#### Validation Checklist:
* `✓ Total Verified Teams matches Stage 1 group capacity.`
* `✓ Stage 1 Groups × Qualify Count == Stage 2 total team capacity.`
* `✓ Qualify Count < Teams Per Group in every stage.`
* `✓ Point system JSON matrix contains all valid placement ranks.`
* `✓ Tiebreaker cascade rules initialized.`

#### If Invalid:
The system raises an explicit diagnostic warning:
* `✗ Configuration Mismatch: Stage 1 produces 24 qualifying teams (4 groups × 6), but Stage 2 is configured for 16 teams. Fix Stage 2 group capacity or adjust qualify count.`

---

### STEP 3 — LOCK CONFIGURATION & ROSTER

Once the registration deadline passes (e.g. 30 minutes before first lobby):
1. Admin reviews all pending team payment proofs and marks them `verified` or `rejected`.
2. Admin clicks **"Lock Registration & Roster"**.

#### State & Immutability Rules:
* **Team Rosters Locked:** Captains and players can no longer modify usernames, IGNs, or team logos.
* **Room Slot Preservation:** `tournament_teams.room_slot` assigned during registration is **strictly frozen** and preserved throughout the tournament.
* **Pipeline Structure Locked:** Stages can no longer be deleted if active teams are assigned.

---

### STEP 4 — TEAM ASSIGNMENT

* **Stage 1:** All verified teams in `tournament_teams` are automatically mapped as eligible for Stage 1.
* **Downstream Stages (Stage 2+):** Receive teams strictly via the **Advancement System** (plus designated direct wildcard slots if configured).
* **Roster Health Check:** The system verifies:
  - 0 disqualified teams assigned.
  - 0 banned entity matches (IGN, WhatsApp, UID).
  - 0 duplicate team IDs across groups.

---

### STEP 5 — GROUP DRAW & SEEDING

The operator clicks **"Prepare Group Draw"** on Stage 1.

#### The 4-Step Draw Protocol:
1. **Prepare (Dry Run Preview):**
   - System calculates group distribution in memory.
   - `GroupDrawPreviewModal` opens.
   - **Zero database rows are written.**
2. **Review & Shuffle:**
   - Admin inspects the balance of teams across Group A, B, C, D.
   - Admin can click **"Re-Shuffle Seeds"** to randomize.
   - If two rival or sister teams land in the same group, admin can manually drag-and-drop a team between groups.
3. **Approve & Commit:**
   - Admin clicks **"Approve & Commit Groups"**.
   - `stage_groups` and `stage_group_teams` rows are inserted in the database.
   - Each team is assigned `seed` within its group (e.g. Seed 1-12).
   - Original `tournament_teams.room_slot` remains untouched.
4. **Lock:**
   - Stage status transitions from `pending` ➔ `group_draw` / `ongoing`.
   - Audit log records `stage_groups_generated` with actor UUID and roster distribution.

---

### STEP 6 — MATCH GENERATION & ROOM DISPATCH

1. **Batch Match Creation:**
   - Admin clicks **"Batch Schedule Matches"** in the stage cockpit.
   - Admin selects map rotation (e.g. 3 matches per group: *Bermuda*, *Purgatory*, *Kalahari*).
   - System automatically generates matches linked to `(stage_id, stage_group_id)`.
2. **Credential Management:**
   - 15 minutes before lobby launch, operator enters `Room ID` and `Room Password` on the match card.
   - Operator clicks **"Broadcast Credentials"**:
     - Sends automated WhatsApp dispatch to group captains.
     - Publishes credentials to verified players in their authenticated dashboard.

---

### STEP 7 — LIVE SCORE ENTRY (SCOREKEEPER WORKFLOW)

When a match concludes and the result screenshot is received:
1. Operator navigates to the **Scorekeeper Console** tab.
2. Selects the match (e.g. `Stage 1 ➔ Group A ➔ Match 1`).
3. Form displays the exact 12-16 teams in that group.
4. Operator inputs:
   - Placement (1 to 12).
   - Team Kills.
   - Penalties (if any, with required reason).
   - Player Kills (optional for MVP tracking).
5. **Real-Time Input Sanity Bar:**
   - `✓ All placements 1-12 filled (No duplicates)`
   - `✓ Total match kills: 42 / 44 (Valid)`
6. Operator clicks **"Submit Match Scores"**.

---

### STEP 8 — RESULT VERIFICATION & AUTOMATIC STANDINGS SYNC

1. **State Transition:** Match status updates to `completed`.
2. **Automatic Score Aggregation:**
   - Backend automatically invokes `aggregateGroupScores(stage_group_id)`.
   - Aggregator reads all completed matches for that group and performs an **idempotent full recalculation**:
     $$\text{total\_points} = \sum \text{match\_results.points}$$
     $$\text{total\_kills} = \sum \text{match\_results.kills}$$
     $$\text{wwcd\_count} = \text{count}(\text{placement} = 1)$$
     $$\text{best\_match\_score} = \max(\text{match\_results.points})$$
   - Updates `stage_group_teams` records.
3. **Public Updates:** Public leaderboards and group standings update immediately with qualification badges.

---

### STEP 9 — STANDINGS MONITORING & CUTOFF BOUNDARY

The group standings table displays a distinct visual cutoff boundary:

```
#1  Team Soul           58 pts  (2 WWCD, 34 Kills)  [QUALIFIED]
#2  GodLike Esports     49 pts  (1 WWCD, 28 Kills)  [QUALIFIED]
...
#6  Revenant            28 pts  (0 WWCD, 16 Kills)  [QUALIFIED]
══════════════════════ QUALIFICATION CUTOFF LINE (Top 6) ══════════════════════
#7  Entity Gaming       26 pts  (0 WWCD, 14 Kills)  [ON THE BUBBLE]
#8  Hydra Official      19 pts  (0 WWCD, 10 Kills)  [ELIMINATED]
```

* **Tiebreaker Cascade Applied Deterministically:**
  1. Total Points
  2. Total Kills
  3. WWCD Count
  4. Best Single Match Score

---

### STEP 10 — STAGE COMPLETION INTEGRITY CHECK

When all group matches conclude, the admin prepares to advance teams.

#### Automated Safety Checks (Advancement Blockers):
The **"Advance Teams"** button is strictly disabled if:
* Any match in the stage is still pending or live.
* Any completed match has missing team results.
* **An unresolvable tie exists at the cutoff line** (e.g. Team #6 and Team #7 have identical points, kills, WWCDs, and best match score).

#### Resolving a Cutoff Tie:
If an unresolvable tie is flagged:
1. Operator schedules a 1-match sudden-death playoff round.
2. OR operator applies tournament rulebook manual override (e.g. coin toss, head-to-head) with mandatory audit explanation.

---

### STEP 11 — ADVANCEMENT PREVIEW & PROMOTION COMMIT

1. **Click "Preview Advancement":**
   - `AdvancementPreviewModal` displays:
     - Group A: 6 teams advancing.
     - Group B: 6 teams advancing.
     - Group C: 6 teams advancing.
     - Group D: 6 teams advancing.
     - Total: 24 teams moving to Stage 2 (Semi-Finals).
     - Points Carry-Forward: Shows carry-forward values or confirms fresh reset to 0.
     - Target Group Seeding in Stage 2.
2. **Admin Confirmation:**
   - Admin clicks **"Confirm & Commit Promotion"**.
3. **Atomic System Operations:**
   - Row written to `qualification_snapshots` (immutable historical record).
   - 24 teams inserted into Stage 2 `stage_group_teams`.
   - Stage 1 status locked to `completed`.
   - Stage 2 status set to `ongoing` / `ready`.
   - Audit log records `teams_promoted_to_next_stage`.
   - Public team cards and leaderboards update with emerald `QUALIFIED` status.

---

## 3. Immutability & Safety Rules Summary

| Stage Lifecycle Phase | What Can Be Modified | What Is Immutable |
|---|---|---|
| **Phase 1: Setup** | Everything (stages, rules, points, dates) | Nothing |
| **Phase 2: Roster Locked** | Match schedules, group configuration | Player IGNs, team names, registration room slots |
| **Phase 3: Groups Drawn** | Match times, room credentials | Group team membership (requires explicit move action) |
| **Phase 4: Matches Live** | Live match scores, penalties | Stage structure, teams per group |
| **Phase 5: Stage Completed** | Nothing (Read-only) | Scores, standings, qualification snapshots, promoted teams |

> 🔒 **Superadmin Reopen Override:** A completed stage can ONLY be unlocked by a user with role `superadmin`. Reopening requires typing a confirmation phrase, generates a critical audit record, and clears downstream target groups for clean re-advancement.

---

## 4. Next Step for Operators
To begin running a tournament qualifier:
1. Navigate to `/admin/tournaments/[id]`.
2. Click **"Qualifier Manager"** (or open the Stages tab).
3. Follow the highlighted **"Next Operational Step"** action bar.
