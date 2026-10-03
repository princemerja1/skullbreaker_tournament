# OPERATOR JOURNEY: SKULLBREAKER ESPORTS QUALIFIER ADMIN
## Agent 1: Tournament Operator Perspective

---

### Persona Profile: The Tournament Operator ("Sam")
* **Role:** Lead Tournament Admin / Operations Marshal at SkullBreaker.
* **Working Environment:** High-stress tournament night, 3 active Discord/WhatsApp organizer channels, 64-128 team captains asking for room credentials, live casters waiting on updated bracket overlays, clock ticking down to Match 1 lobby launch.
* **Primary Fear:** "Did I accidentally qualify the wrong team? Did I double-draw groups after scores were entered? Why is the cutoff line showing 4 teams when 5 should advance? Will casters broadcast wrong standings?"
* **Guiding Mantra:** *Never make me guess what to do next. Never execute destructive changes without previewing. Give me a clear checklist.*

---

## 1. The Complete End-to-End Operator Journey

```
[Phase 0: Registration & Setup]
       │
       ▼
[Phase 1: Pipeline & Stage Architecture]
       │
       ▼
[Phase 2: Roster Verification & Registration Lock]
       │
       ▼
[Phase 3: Group Draw & Seeding Verification]
       │
       ▼
[Phase 4: Match Setup & Room Broadcast]
       │
       ▼
[Phase 5: Live Match Operations & Scorekeeping]
       │
       ▼
[Phase 6: Result Verification & Audit Review]
       │
       ▼
[Phase 7: Standings Validation & Cutoff Tiebreaker Resolution]
       │
       ▼
[Phase 8: Advancement Preview & Promotion]
       │
       ▼
[Phase 9: Next Stage / Grand Finals Handover & Finalization]
```

---

## 2. Phase-by-Phase Operator Experience

### Phase 0: Setup & Tournament Context
* **Where Sam starts:** `/admin/tournaments/[id]`
* **What Sam sees first:** 
  - Tournament status badge (e.g. `REGISTRATION`), team registration tally (e.g. `48 / 64 Teams`).
  - Top action bar with direct links: **Qualifier Pipeline Manager**, **Teams & Payments**, **Matches**, **Audit Logs**.
* **Decisions Sam makes:**
  1. Is this a single-lobby tournament or multi-stage qualifier? (Toggles `is_multi_stage`).
  2. What is the game engine scoring rule? (Free Fire 12-team / BGMI 16-team points matrix).
* **Pain points in legacy UI:** Stages was buried as a tab among 7 tabs; Sam had to guess if stages should be defined before or after teams register.

### Phase 1: Pipeline Configuration (Step 0 & Step 1)
* **Where Sam goes:** `/admin/tournaments/[id]/qualifier`
* **What Sam sees:** Visual interactive horizontal node diagram:
  `Stage 1 (Round of 48) ➔ Stage 2 (Semi-Finals - 24) ➔ Grand Finals (12)`
* **Sam's Action:**
  - Sam can either click **"Auto-Generate Pipeline from 48 Teams"** (which applies battle-tested esports templates: 4 groups of 12 ➔ top 6 advance to 2 groups of 12 ➔ top 6 advance to 1 final group of 12).
  - OR manually configure Stage 1:
    - Stage Name: `Round of 48 - Qualifiers`
    - Teams per group: `12`
    - Qualify count per group: `6`
    - Seeding: `Random` (or `Manual` / `Serpentine`)
    - Points Carry Forward: `OFF` for Qualifiers, `ON` for Semis to Finals if requested.
* **Automated Safety Check:** System gives Sam instant green checks:
  - `✓ 48 Teams divide into 4 equal groups of 12`
  - `✓ 4 groups × 6 qualifying = 24 teams (Matches Stage 2 input capacity exactly)`
  - `READY TO PROCEED`

### Phase 2: Roster Verification & Registration Lock (Step 2 & Step 3)
* **What happens:** Registration window closes 30 minutes before first match.
* **Sam's decisions:**
  1. Verify pending payment screenshots (approve/reject).
  2. Sam clicks **"Lock Registration & Roster"**.
* **What the system does:**
  - Status becomes immutable for participant edits.
  - Team names, player IGNs, room slot numbers are frozen.
  - System checks for DQ/Banned entities automatically.

### Phase 3: Group Draw & Seeding (Step 4 & Step 5)
* **Sam's stress point:** "If I draw groups, will it mess up registered room slots or leak to captains before ready?"
* **Workflow:**
  1. Sam clicks **"Prepare Group Draw"** on Stage 1.
  2. Modal opens: **Group Draw Preview (Dry Run)**.
     - Group A: 12 teams
     - Group B: 12 teams
     - Group C: 12 teams
     - Group D: 12 teams
  3. Sam inspects team balance. If Sam wants to shuffle, clicks **"Re-shuffle Seed"**.
  4. Sam notices Team 'X' and Team 'Y' (same clan) are both in Group A. Sam can drag Team 'Y' to Group B.
  5. Sam clicks **"Approve & Commit Draw"**.
  6. **Immutability rule:** Once committed, Stage moves to `DRAW_COMPLETED` (or `STAGE_READY`). Original registration `room_slot` on `tournament_teams` is untouched; group-specific seeds live in `stage_group_teams.seed`.

### Phase 4: Match Setup & Lobby Credentials (Step 6)
* **Sam's workload:** Group A plays 3 matches, Group B plays 3 matches.
* **System automation:**
  - With one click, **"Batch Generate Stage Matches"**, the system creates:
    - Group A: Match 1 (Bermuda / Erangel, 18:00), Match 2 (Purgatory / Miramar, 18:40), Match 3 (Kalahari / Sanhok, 19:20).
  - Sam can enter Room ID / Room Password per match and click **"Generate WhatsApp Broadcast"** or in-app notification to Captains in Group A.

### Phase 5: Live Match Operations & Scorekeeping (Step 7)
* **Context:** Match 1 finishes. Screenshot arrives in WhatsApp/Discord admin channel.
* **Sam's requirements:**
  - Scorekeeper dashboard must show only Group A - Match 1.
  - Form must auto-populate the exact 12 teams in Group A (no wrong teams selectable).
  - Quick keyboard entry: Team placement (1 to 12) + Team Kills.
  - Individual player kills entry for MVP calculations.
* **Instant validation:**
  - Placements cannot have duplicates (cannot have two #1 placements).
  - Total kills cannot exceed players in the lobby (e.g. max 44 kills in a 48-player lobby).
  - Sam clicks **"Submit Match Scores"**.

### Phase 6: Automatic Standings Sync & Verification (Step 8 & Step 9)
* **What happens immediately:**
  - The backend runs `aggregateGroupScores(stage_group_id)`.
  - In 150ms, `stage_group_teams` total points, total kills, WWCD count, and best match score are recalculated idempotently.
  - The live leaderboard updates with a clear cutoff line:
    ```
    #1 Team Alpha     42 pts (1 WWCD)  [QUALIFIED]
    #2 Team Beta      38 pts (0 WWCD)  [QUALIFIED]
    ...
    #6 Team Foxtrot   22 pts (0 WWCD)  [QUALIFIED]
    --------------------------------------------- Cutoff Line (Top 6)
    #7 Team Golf      21 pts (0 WWCD)  [ON THE BUBBLE]
    #8 Team Hotel     18 pts (0 WWCD)  [ELIMINATED]
    ```

### Phase 7: Stage Completion & Cutoff Resolution (Step 10)
* **Trigger:** All 3 matches for all 4 groups in Stage 1 are completed.
* **Stage Completion Health Check:**
  - Sam opens Stage 1 controls. The button **"Advance Teams to Stage 2"** is disabled if:
    - Any match is still pending or live.
    - Any group has an unresolvable cutoff tie (e.g. Team #6 and Team #7 have identical points, kills, WWCDs, and best match).
* **If there is a tie:** 
  - System sounds an amber alert: *"Cutoff Tie Detected in Group B between Team Hydra and Team GodL (22 Pts, 14 Kills, 0 WWCD, 12 Best)"*.
  - System gives Sam 2 explicit choices:
    1. Enter Super-Over / Tiebreaker Match result.
    2. Admin Rulebook Override (with mandatory audit reason field).

### Phase 8: Advancement Preview & Commit (Step 11)
* **Sam's critical step:** Sam clicks **"Preview Advancement"**.
* **What Sam sees:**
  - Group A: 6 teams advancing ➔ mapped to Stage 2 Group distribution.
  - Group B: 6 teams advancing.
  - Group C: 6 teams advancing.
  - Group D: 6 teams advancing.
  - Total: 24 teams advancing to Stage 2 (Semi-Finals).
  - Carry-forward preview: `Points reset to 0` (or `Carry-forward values: [List]`).
* **Confirmation:** Sam clicks **"Confirm & Commit Advancement"**.
* **System Actions:**
  - Qualification snapshot row created in DB.
  - Stage 1 status locked to `COMPLETED`.
  - Stage 2 groups populated with 24 advancing teams.
  - Public badges update to `QUALIFIED` / `ELIMINATED`.
  - Audit log captures admin UUID, timestamp, and promoted team IDs.

---

## 3. Operator Summary Table

| Stage Step | Operator Intent | System Guardrail | Operator Output |
|---|---|---|---|
| 0. Setup | Plan tournament flow | Template verification | Pipeline draft |
| 1. Registration | Collect verified teams | Payment verification, ban checks | Verified team roster |
| 2. Group Draw | Assign balanced groups | Preview modal, drag/drop adjustment | Sealed groups & seed |
| 3. Matches | Schedule lobbies | Pre-linked to stage & group | Match schedule & rooms |
| 4. Scoring | Rapid result entry | Placements/kills consistency checks | Match results saved |
| 5. Standings | Monitor cutoff battle | Idempotent automated aggregation | Real-time standings |
| 6. Cutoff Check | Verify qualifiers | Automatic 5-level tiebreaker cascade | Clean qualification list |
| 7. Promotion | Move teams to next stage | Strict Advancement Preview modal | Next stage ready |
