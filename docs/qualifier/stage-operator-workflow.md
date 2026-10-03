# STAGE OPERATOR WORKFLOW: COMPLETE STAGE LIFECYCLE DEEP DIVE
## Agent 4: Stage Workflow Specialist

---

## 1. Single Stage Operational Lifecycle

Every stage in a SkullBreaker Qualifier follows a strict, deterministic sequence:

```
[1. STAGE DEFINITION]
        │
        ▼
[2. TEAM ASSIGNMENT & ROSTER SEAL]
        │
        ▼
[3. GROUP CONFIGURATION & DRAW PREVIEW]
        │
        ▼
[4. DRAW APPROVAL & ROSTER LOCK]
        │
        ▼
[5. MATCH GENERATION & ROOM DISPATCH]
        │
        ▼
[6. MATCH EXECUTION & SCORE ENTRY]
        │
        ▼
[7. SCORE AGGREGATION & STANDINGS SYNC]
        │
        ▼
[8. CUTOFF VALIDATION & TIE RESOLUTION]
        │
        ▼
[9. ADVANCEMENT PREVIEW]
        │
        ▼
[10. STAGE COMPLETION & PROMOTION COMMIT]
```

---

## 2. Step-by-Step Execution Rules

### Step 1: Stage Definition
* **Required Inputs:**
  - `stage_name` (e.g. "Round of 64 - Qualifiers")
  - `stage_type` ("qualifier", "semi_final", "final", "league")
  - `teams_per_group` (default 12 for Free Fire, 16 for BGMI)
  - `qualify_count` (number of teams advancing per group)
  - `seeding_method` ("random", "serpentine", "manual")
  - `points_carry_forward` (boolean)
  - `whatsapp_group_link` (optional group link for captains)
* **Validations:**
  - `teams_per_group` must be between 2 and 24.
  - `qualify_count` must be strictly less than `teams_per_group`.
  - Next stage (if present) must have capacity $\ge (\text{number of groups} \times \text{qualify\_count})$.
* **Rollback:** Stage can be deleted as long as status is `pending` and no matches have been played.

### Step 2: Team Assignment & Roster Seal
* **How Teams Enter the Stage:**
  - *Stage 1:* From verified tournament registrations.
  - *Stage $N > 1$:* From the previous stage's completed promotion, plus any designated direct wildcard invites.
* **Checks Before Sealing:**
  - No pending payment verifications.
  - No unregistered player slots.
  - Zero disqualified or banned teams included.
* **Lock Effect:** Once sealed, teams cannot be added to this stage without explicit admin intervention.

### Step 3: Group Configuration & Draw Preview (Dry Run)
* **How Draw Works:**
  - Admin clicks **"Prepare Group Draw"**.
  - Server executes `previewGroupDraw(stageId, tournamentId)`.
  - **Zero Database Writes Occur** during preview.
  - The modal displays:
    - Target group count: $\lceil \text{Total Teams} / \text{Teams Per Group} \rceil$.
    - Distribution of teams across Group A, B, C, etc.
    - Seeding indicator (Random seed #1-#12, or Serpentine ranking based on Stage 1 performance).
* **Controls in Preview:**
  - `[Re-Shuffle]`: Generates a fresh random seed arrangement.
  - `[Drag & Drop Swap]`: Allows moving a team from Group A to Group B (with auto-balance check).

### Step 4: Draw Approval & Roster Lock
* **Action:** Admin clicks **"Approve & Lock Groups"**.
* **Database Operations:**
  - `stage_groups` records inserted/updated.
  - `stage_group_teams` records created with `seed` and initial points = 0 (or carry-forward points if enabled).
  - Stage status moves from `pending` ➔ `group_draw` / `ongoing`.
* **Lock Effect:** Groups and team group assignments are now **LOCKED**. Individual teams can only be moved via explicit audit-logged `moveTeamBetweenGroups()`.

### Step 5: Match Setup & Room Dispatch
* **Batch Generator:**
  - Admin selects number of matches per group (e.g. 3 matches per group).
  - Admin picks map rotation:
    - Match 1: Erangel / Bermuda
    - Match 2: Miramar / Purgatory
    - Match 3: Sanhok / Kalahari
  - System generates `tournament_matches` linked to `(stage_id, stage_group_id)`.
* **Room Dispatch:**
  - Operator fills in `Room ID` and `Password` 15 minutes before match start.
  - Operator clicks **"Broadcast Credentials"** (WhatsApp + In-App Notification).

### Step 6: Live Score Entry & Result Verification
* **Operator Console:**
  - Selects Match (e.g. Group A - Match 1).
  - Inputs placements (1 to 12) and kills per team.
  - System validates:
    - Each team placement is unique.
    - Total kills $\le$ lobby player maximum.
  - Operator clicks **"Submit Match Scores"**.

### Step 7: Automatic Score Aggregation
* **Trigger:** Post-score submit server action automatically invokes `aggregateGroupScores(stage_group_id)`.
* **Guarantees:**
  - Idempotent full recalculation from all completed matches in the group.
  - Updates `stage_group_teams`: `total_points`, `total_kills`, `wwcd_count`, `best_match_score`, `matches_played`.
  - Standings table refreshes instantly.

### Step 8: Standings Audit & Tiebreaker Resolution
* **Automatic 5-Level Tiebreaker Cascade:**
  1. Level 0: Non-Disqualified > Disqualified
  2. Level 1: Total Points
  3. Level 2: Total Kills
  4. Level 3: WWCD Count
  5. Level 4: Best Single Match Score
  6. Level 5: Unresolvable Cutoff Tie
* **Safety Block:** If an unresolvable tie exists at the cutoff rank (e.g. Team #6 and #7 have identical stats across all 5 levels), the system triggers a **Cutoff Tie Flag** and **disables the Advancement button**.
* **Tie Resolution:** Admin can either:
  1. Schedule a 1-match tiebreaker round.
  2. Apply rulebook coin-toss / head-to-head manual decision with mandatory audit comment.

### Step 9: Advancement Preview
* **Modal Trigger:** Admin clicks **"Preview Advancement"**.
* **Visual Audit:**
  - Displays list of all qualifying teams across every group.
  - Displays cutoff lines clearly.
  - Displays carry-forward calculations for next stage.
  - Displays target groups in Stage $N+1$.

### Step 10: Promotion Commit & Stage Completion
* **Action:** Admin confirms modal.
* **Atomic Operations:**
  1. `qualification_snapshots` persisted with complete ranked standings and metadata.
  2. Advancing teams inserted into `stage_group_teams` of next stage.
  3. Stage status updated to `completed`.
  4. Next stage status set to `ongoing` / `ready`.
  5. Immutable lock applied to Stage $N$.
