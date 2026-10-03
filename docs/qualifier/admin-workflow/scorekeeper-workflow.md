# SCOREKEEPER OPERATOR WORKFLOW: HIGH-PRESSURE MATCH RESULTS
## Agent 5: Scorekeeper Workflow Specialist

---

## 1. Operational Realities of Esports Scorekeeping

1. **Time Stress:** In BGMI or Free Fire tournaments, matches end within 15-22 minutes. The gap between matches is only 5-10 minutes. 
2. **Input Source:** Operators receive an in-game end-screen screenshot via Discord/WhatsApp or spectator feed.
3. **Common Mistakes:**
   - Swapping Team Placement (e.g. typing #2 instead of #3).
   - Typing typo in kills (e.g. 14 instead of 4).
   - Forgetting to score absent teams.
   - Leaving scores in "draft" without triggering leaderboard recalculation.
4. **Primary Goal:** Enter 12-16 team scores within **90 seconds** with zero math errors and zero double-counting.

---

## 2. Match Scorekeeper Interface Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  SCOREKEEPER CONSOLE — Stage 1: Round of 48                                │
│                                                                             │
│  Select Match: [ Group A — Match 2 (Purgatory) ▼ ]   Status: [LIVE ➔ SCORE] │
│  Scheduled: 18:40 IST  │ Total Lobby Teams: 12  │ Point System: FF Standard │
├─────────────────────────────────────────────────────────────────────────────┤
│  ⚡ QUICK FILL ASSISTANT:                                                   │
│  [ Upload End-Screen Screenshot (OCR / Auto-detect) ] or [ Manual Fast Grid]│
├─────────────────────────────────────────────────────────────────────────────┤
│  MATCH RESULTS GRID                                                         │
│                                                                             │
│  #  Team Name           Place (1-12)   Kills   Penalties  Pts   Player Kills│
│  ─────────────────────────────────────────────────────────────────────────  │
│  1  TEAM SOUL           [ 1  ] (12 pts) [ 9  ]  [ 0  ]     21   [Details +] │
│  2  GODLIKE ESPORTS     [ 2  ] ( 9 pts) [ 7  ]  [ 0  ]     16   [Details +] │
│  3  BLIND ESPORTS       [ 3  ] ( 8 pts) [ 4  ]  [ 0  ]     12   [Details +] │
│  4  OR ESPORTS          [ 4  ] ( 7 pts) [ 2  ]  [ 0  ]      9   [Details +] │
│  5  REVENANT            [ 5  ] ( 6 pts) [ 3  ]  [ -2 ]*     7   [Rule: Late]│
│  ...                                                                        │
│  12 HYDRA OFFICIAL      [ 12 ] ( 0 pts) [ 0  ]  [ 0  ]      0   [Details +] │
├─────────────────────────────────────────────────────────────────────────────┤
│  REAL-TIME SANITY CHECK BAR:                                                │
│  ✓ All 12 Placements Filled (1 to 12 Unique)                                │
│  ✓ Total Match Kills: 41 / 44 (Plausible)                                   │
│  ✓ WWCD Awarded to: Team Soul (#1)                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  [ Clear Form ]        [ Save as Draft ]        [ ✓ SUBMIT & SYNC STANDINGS]│
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The 4-State Match Result Lifecycle

```
[1. DRAFT]
    │
    ▼ (Operator submits scores)
[2. SUBMITTED] (Automatic aggregation updates group standings in background)
    │
    ▼ (Admin reviews sanity metrics / dispute window closes)
[3. VERIFIED] (Score locked against accidental frontend edits)
    │
    ▼ (Stage is completed)
[4. LOCKED] (100% immutable; editable only via Superadmin Reopen)
```

### State Definitions & Permissions:
* **DRAFT:** Scores entered by scorekeeper on client side. Unsaved or partially saved. No standings aggregation.
* **SUBMITTED:** Written to `match_results`. `aggregateGroupScores(stage_group_id)` runs automatically. Standings update immediately.
* **VERIFIED:** Flag `is_verified = true` set on match. Standard admins cannot edit without clicking "Unlock for Correction".
* **LOCKED:** Associated stage has status `completed`. The server action `bulkSubmitMatchScores` explicitly rejects any updates for locked stages.

---

## 4. Error Detection & Guardrails

| Error Condition | System Response | Block or Warn? |
|---|---|---|
| **Duplicate Placement** (Two teams both set to #1) | Highlight duplicate rows in bright red: *"Duplicate placement #1"*. | **BLOCK SUBMISSION** |
| **Missing Placement** (One team left blank) | Highlight empty row: *"Placement required for all participating teams"*. | **BLOCK SUBMISSION** |
| **Impossible Total Kills** (Sum of team kills $> \text{lobby players} - 1$) | Red alert: *"Total lobby kills (48) exceeds maximum lobby player capacity (44)"*. | **BLOCK SUBMISSION** |
| **Negative Kills** (Typo like -2) | Form input validation blocks values $< 0$. | **BLOCK SUBMISSION** |
| **Penalty Points without Reason** | Requires text input if penalty points $> 0$. | **WARN / REQUIRE** |
| **Disqualified Team Scored** | System automatically grays out DQ'd teams with 0 points and 0 kills. | **AUTO-HANDLED** |

---

## 5. Rapid Match Correction Workflow

What happens if an admin realizes 15 minutes later that Team Blind was awarded 5 kills instead of 3?

1. Admin navigates to `/admin/tournaments/[id]/qualifier` ➔ Tab: `Matches & Rooms`.
2. Locates Group A - Match 2.
3. Clicks **"Edit Scores / Correction"**.
4. A warning modal prompts: *"This match is already verified and aggregated into Group A standings. Modifying scores will trigger automatic leaderboard recalculation. Proceed?"*
5. Admin adjusts Kills from 5 to 3.
6. Admin inputs Reason for Correction: *"Typo on kill count verified from stream replay"*.
7. Admin clicks **"Save & Recalculate"**.
8. **Under the Hood:**
   - `match_results` row updated.
   - `aggregateGroupScores(group_a_id)` executes.
   - `audit_logs` records previous score, new score, admin UUID, and justification text.
   - Group A leaderboard and qualification cutoff rank recalculate deterministically.
