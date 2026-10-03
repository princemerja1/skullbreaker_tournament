# ADMIN INFORMATION ARCHITECTURE (IA) & UX SPECIFICATION
## Agent 3: Admin UX Architect

---

## 1. Architectural Model Decision

### Problem Statement:
Should the tournament operator experience be:
1. **A Single Giant Dashboard?** (High information density, but high cognitive overload and scrolling fatigue).
2. **A Pure Linear Wizard/Guided Workflow?** (Great for initial setup, but unusable during live tournament emergencies when rapid jumping between matches and groups is required).
3. **The Recommended Hybrid Model: "Cockpit Dashboard + Stage Operation Rail"**

### Decision: The Cockpit + Stage Rail Model
Esports operators run tournaments in two distinct mental modes:
1. **Planning Mode (Setup):** Linear, step-by-step validation (`Stage 1 ➔ Stage 2 ➔ Finals`).
2. **Execution Mode (Live Night):** Rapid switching between Match Scorekeeping, Group Leaderboards, Room Credential Broadcasts, and Disqualifications.

Therefore, the UX is structured into:
* **The Global Stage Pipeline Rail (Top Bar):** Visual horizontal stage nodes showing real-time status (`Completed`, `Active`, `Pending`), team counts, and progression arrows.
* **The Stage Mission Cockpit (Center View):** Focused entirely on the selected stage, divided into 4 clear operational tabs:
  1. `Roster & Groups` (Draw, balance, seed)
  2. `Matches & Rooms` (Lobbies, scheduling, credentials, WhatsApp dispatch)
  3. `Live Scorekeeper` (Rapid keyboard-driven score entry)
  4. `Standings & Cutoff` (Leaderboards, tiebreakers, advancement preview & promotion)
* **The Emergency Drawer (Bottom/Side):** Quick access to Audit Logs, Recalculate Standings, and Disqualification actions.

---

## 2. Screen-by-Screen Information Architecture

```
/admin/tournaments/[id]/qualifier
│
├── [Global Stage Pipeline Rail]
│   ├── Stage 1: Round of 48 [COMPLETED - 48 Teams, 4 Groups]
│   ├── Stage 2: Semi-Finals [ACTIVE - 24 Teams, 2 Groups] ◄ (Currently Selected)
│   └── Stage 3: Grand Finals [PENDING - 12 Teams, 1 Group]
│
├── [Stage Control Header]
│   ├── Title: "Stage 2 — Semi-Finals"
│   ├── Stage Status Badge: "ACTIVE (Matches in Progress: 4/6)"
│   ├── Parameter Chips: "Teams/Group: 12 | Top 6 Qualify | Carry-Forward: OFF | Seeding: Random"
│   └── Primary Action Button: Dynamic based on state
│       - If Pending: [Prepare Group Draw]
│       - If Drawn: [Batch Schedule Matches]
│       - If All Matches Done: [Review Standings & Cutoff]
│       - If Standings Audited: [Preview Advancement]
│
├── [Tabbed Operational Cockpit]
│   │
│   ├── TAB 1: Roster & Groups
│   │   ├── Summary bar: "24 Eligible Teams | 2 Groups Configured | 0 Unassigned"
│   │   ├── Group Cards (Group A, Group B) with team seeds and slot numbers
│   │   ├── Drag-and-drop manual team re-balancer
│   │   └── Actions: [Re-shuffle Draw], [Export Group PDF / WhatsApp Text]
│   │
│   ├── TAB 2: Matches & Rooms
│   │   ├── Batch Match Generator ("Create 3 matches for Group A, 3 matches for Group B")
│   │   ├── Match Cards:
│   │   │   ├── Match #, Map, Scheduled Time, Day
│   │   │   ├── Room ID & Password input inline with [Save & Copy]
│   │   │   └── Status selector (Scheduled ➔ Live ➔ Completed)
│   │   └── WhatsApp Broadcast Generator button (sends Room ID/Pass to captains)
│   │
│   ├── TAB 3: Scorekeeper Console
│   │   ├── Match Quick-Selector (Dropdown filtered to Active Stage matches)
│   │   ├── Keyboard-optimized score grid (Rank, Team, Kills, Penalties, Total)
│   │   ├── Live sum verification badge: "Total Lobby Kills: 42/44 ✓"
│   │   └── Actions: [Save Scores & Aggregate], [Discard Changes]
│   │
│   └── TAB 4: Standings & Advancement
│       ├── Group Standings Tables with live qualification cutoff line
│       ├── Cutoff Tiebreaker Warning Banner (if tie detected)
│       ├── Tiebreaker inspection modal (Points ➔ Kills ➔ WWCD ➔ Best Match)
│       └── [Preview Advancement Modal] ➔ [Commit Promotion to Stage 3]
│
└── [Collapsible Audit Trail Drawer]
    └── Filterable table of all actions: timestamp, admin email, action type, before/after diff
```

---

## 3. Cognitive Load Optimization Guidelines

1. **Rule of One Primary Action:** At any given state, there is exactly **ONE highlighted primary button** in the Stage Control Header. The operator is never left wondering "what button do I click next?".
2. **Context-Sensitive Navigation:** When the admin switches to the `Scorekeeper Console`, the match dropdown is automatically pre-selected to the *first pending or live match* of the active stage.
3. **No Hidden State:** Every team card shows its origin (e.g. `From Stage 1 - Group A #2`).
4. **Permanent Safety Visuals:**
   * Completed stages are tinted with a subtle dark emerald tone.
   * Active stages have an animated glowing indigo boundary.
   * Pending stages are muted zinc.
   * Red warning accents appear ONLY when admin action is urgently needed (e.g., Cutoff Tie detected).
