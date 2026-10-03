# SKULLBREAKER QUALIFIER — ADMIN WORKFLOW MASTER SPECIFICATION v2
## The Authoritative, Stress-Tested Operational Standard for Esports Tournament Organizers

---

## 1. Resolved Foundational Design Questions

### Question 1: The Room Slot Hierarchy vs Stage Seeding
To prevent conflation and bugs, the system enforces a strict 4-tier slot model:
1. **Registration Room Slot (`tournament_teams.room_slot`):** Assigned when payment is verified (Slot 1 to 64). **Frozen permanently.** Represents the team's tournament ID across the entire event.
2. **Stage Seed (`stage_group_teams.seed`):** Specific to a stage group (e.g. Seed 1 to 12). Assigned during the Group Draw (Random, Serpentine, or Manual).
3. **Qualifier Group Slot:** Team's slot inside a specific stage lobby (e.g. Group B, Slot 4).
4. **Match Room Slot:** The physical lobby slot used in the in-game room (derived from the group seed).
* **Rule:** `tournament_teams.room_slot` is **NEVER OVERWRITTEN** by group draws or stage promotions.

### Question 2: WhatsApp & External Notifications Architecture
* **Architectural Rule:** WhatsApp is an **asynchronous optional notification layer**, NOT a hard blocking dependency.
* If the WhatsApp API or Webhook fails, the tournament operation continues smoothly.
* In-app player dashboards and SMS/email fallbacks provide redundant delivery of Room ID and Passwords.

### Question 3: The Complete Disqualification (DQ) Lifecycle
```
[ ACTIVE TEAM ] ─── (Rules Infraction: Hacks / Toxic / Ban Evasion) ───► [ DISQUALIFIED ]
                                                                                │
                                                                                ▼
[ REVERSED / REINSTATED ] ◄─── (Superadmin Appeal Approved) ────────────────────┘
```
* **Existing Match Results:** Preserved in database to maintain historical accuracy for opponent kill points and placements.
* **Standings Effect:** Team is assigned Level 0 tiebreaker status (automatically ranks last below all active teams).
* **Automatic Standings Sync:** Applying a DQ immediately triggers `aggregateGroupScores` for the team's active group.
* **Advancement Effect:** DQ teams are strictly blocked from qualifying regardless of points. The next eligible team moves up above the cutoff line.
* **Reversal:** Only a `superadmin` can reverse a DQ, requiring an audit justification entry.

### Question 4: The 5-Level Cutoff Tiebreaker Resolution Protocol
When teams have identical points and kills at the cutoff boundary:
```
[ Level 1: Total Points ] ➔ [ Level 2: Total Kills ] ➔ [ Level 3: WWCD Count ] ➔ [ Level 4: Best Match Score ]
                                                                                           │
                                                                                           ▼
                                                                           [ Level 5: Unresolvable Tie ]
                                                                                           │
                                                                                           ▼
                                                                           [ EXCEPTION CENTER ALERT ]
```
If Level 5 is triggered at the cutoff rank:
1. **System Behavior:** Automatic advancement is **BLOCKED**. An amber banner appears in the Cockpit.
2. **Admin Resolution Options (In-App Modal):**
   * **Option A: Sudden-Death Playoff:** Schedule a 1-match tiebreaker round between the tied teams.
   * **Option B: Expand Cutoff:** Advance both teams (if downstream stage group capacity permits).
   * **Option C: Rulebook Head-to-Head / Coin Toss Override:** Admin selects the advancing team, entering a mandatory audit comment citing the rulebook clause.
   * **Action:** Selection updates `stage_group_teams.qualification_rank` and resolves the exception.

### Question 5: Score Lifecycle & Post-Advancement Corrections
The 4-stage score lifecycle:
1. **DRAFT:** Client-side only. Fast entry grid.
2. **SUBMITTED:** Written to DB. Triggers automatic idempotent score aggregation.
3. **VERIFIED:** Admin reviews sanity checks. Locks form against accidental keystrokes.
4. **LOCKED:** Associated stage is marked `completed`. Immutable.
* **Correction After Advancement:** If a scoring error is discovered *after* teams are advanced to Stage 2:
  - Standard edits are rejected by the server.
  - Requires **Superadmin Emergency Stage Reopen**.
  - Reopening Stage 1 marks Stage 2 groups as `STALE_UPSTREAM` and prompts the admin to recalculate and re-promote cleanly.

### Question 6: The Real-Time Exception Center
The Admin Cockpit features a first-class **Exception Center** that surfaces operational blockers:
* Missing match scores.
* Unresolved cutoff ties.
* Disqualified teams in qualifying positions.
* Stage configuration arithmetic mismatches.
* Upstream/downstream stage desynchronization.
* Unverified match results.

### Question 7: Dynamic "Next Action" Calculation Engine
The Cockpit's primary action button is dynamically computed using a deterministic rule engine:
```typescript
function computeNextAction(stage, matches, standings, exceptions) {
  if (exceptions.hasCutoffTie) return { label: "Resolve Cutoff Tie", action: "OPEN_TIEBREAK_MODAL", variant: "warning" };
  if (exceptions.hasMissingScores) return { label: "Enter Match Scores", action: "OPEN_SCOREKEEPER", variant: "primary" };
  if (matches.some(m => m.status === 'scheduled')) return { label: "Dispatch Room Credentials", action: "OPEN_ROOM_DISPATCH", variant: "primary" };
  if (stage.status === 'pending') return { label: "Prepare Group Draw", action: "OPEN_DRAW_PREVIEW", variant: "primary" };
  if (stage.status === 'ongoing' && allMatchesCompleted && !exceptions.length) return { label: "Preview Advancement", action: "OPEN_ADVANCEMENT_PREVIEW", variant: "success" };
  return { label: "Stage Complete", action: "NONE", variant: "neutral" };
}
```

---

## 2. The Definitive 14-Step Operator Workflow

```
[ STEP 0: Create Tournament & Select BR Ruleset ]
                     │
                     ▼
[ STEP 1: Configure Stage Pipeline & Progression Rules ]
                     │
                     ▼
[ STEP 2: Pre-Flight Pipeline Mathematical Audit ]
                     │
                     ▼
[ STEP 3: Lock Registration & Finalize Roster ]
                     │
                     ▼
[ STEP 4: Stage 1 Roster Sealing & Ban Verification ]
                     │
                     ▼
[ STEP 5: Group Draw (Dry-Run Preview ➔ Commit) ]
                     │
                     ▼
[ STEP 6: Batch Match Scheduling & Room Credential Dispatch ]
                     │
                     ▼
[ STEP 7: Live Match Execution & Keyboard Score Entry ]
                     │
                     ▼
[ STEP 8: Result Verification & Idempotent Standings Sync ]
                     │
                     ▼
[ STEP 9: Live Cutoff Monitoring & Bubble Tracking ]
                     │
                     ▼
[ STEP 10: Exception Center & Cutoff Tie Resolution ]
                     │
                     ▼
[ STEP 11: Stage Completion Integrity Gate Check ]
                     │
                     ▼
[ STEP 12: Two-Phase Advancement Preview ]
                     │
                     ▼
[ STEP 13: Atomic Promotion Commit & Snapshot Persistence ]
                     │
                     ▼
[ STEP 14: Handover to Downstream Stage ➔ Grand Finals Podium ]
```

---

## 3. High-Impact Dangerous Operations Matrix

| Operation | Dry-Run Preview? | Confirmation Modal? | Minimum Role | Audit Logged? | Rollback Capability |
|---|:---:|:---:|:---:|:---:|---|
| **Group Draw** | ✅ Yes | Explicit Click | Tournament Admin | ✅ Yes | Re-draw allowed until matches start |
| **Batch Match Generation**| ✅ Yes | One-Click Batch | Tournament Admin | ✅ Yes | Individual match delete |
| **Score Submission** | Live Sanity Bar | Inline Button | Tournament Admin | ✅ Yes | Re-score allowed with diff audit |
| **Score Correction** | Delta Preview | Reason Prompt | Tournament Admin | ✅ Yes (High) | Re-calculates idempotently |
| **Team Disqualification**| Immediate Warning | Danger Modal | Tournament Admin | ✅ Yes (Critical)| Reversible by Superadmin |
| **Cutoff Tie Override** | Standings Diff | Reason Prompt | **Superadmin** | ✅ Yes (Critical)| Re-run tiebreak |
| **Advancement Commit** | ✅ Full Standings Modal| Typed Confirmation | Tournament Admin | ✅ Yes (Critical)| Reversible only via Reopen |
| **Stage Reopen** | System Impact Alert | Typed Confirmation | **Superadmin** | ✅ Yes (Critical)| Clears downstream stale groups |

---

## 4. The Cockpit Dashboard Specifications

The unified workspace at `/admin/tournaments/[id]/qualifier` provides instant operational clarity:

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ QUALIFIER COMMAND DECK — BGMI Pro League Season 2                                                     │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ STAGE RAIL:  [1. Qualifiers (48) ✓] ───► [2. Semi-Finals (24) ●] ───► [3. Grand Finals (12) ○]        │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 🎯 NEXT ACTION BANNER:                                                                                 │
│ "All 6 Semi-Final matches completed. 0 Exceptions. Ready to advance Top 12 teams to Grand Finals."    │
│ [ Review & Commit Advancement ➔ ] (Glowing Emerald Button)                                             │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ⚠️ EXCEPTION CENTER (0 Active Alerts)  [All systems nominal ✓]                                          │
├────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ OPERATIONAL WORKSPACES:                                                                                │
│ [ 👥 Roster & Groups ]   [ 🎮 Matches & Rooms ]   [ ⚡ Scorekeeper ]   [ 📊 Standings & Advancement ]   │
└────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```
