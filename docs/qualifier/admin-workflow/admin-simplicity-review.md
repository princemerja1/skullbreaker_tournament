# ADMIN SIMPLICITY & COGNITIVE LOAD REDUCTION REVIEW
## Agent 10: UI Simplicity Specialist

---

## 1. Ergonomic Audit of Current Admin Experience

### Friction Points Detected:
1. **Scattered Management Across Multiple URL Paths:**
   - Admin configures stages on `/admin/tournaments/[id]` (Tab: "Stages").
   - Admin configures matches on `/admin/tournaments/[id]` (Tab: "Matches").
   - Admin has a separate dedicated page at `/admin/tournaments/[id]/qualifier`!
   - Having two competing locations for stage management (`StagesPipelineAdmin` vs `StagePipelineEditor`) creates immediate confusion for operators.
2. **Ambiguity Over Next Step:**
   - Operators often ask: *"I approved payment for 48 teams. Do I define stages now, or draw groups, or create matches first?"*
   - There was no top-level "State Progress Indicator" guiding the operator through the stages.
3. **Hidden Safety Hazards:**
   - Dangerous buttons like *"Auto-Define Stages"* had destructive effects (replacing all stages) without strong visual distinction from routine actions.
   - Group draw lacked a visual "Dry Run" before committing to the database.

---

## 2. Minimal Cognitive-Load Redesign Principles

### Principle 1: Consolidate into One Authoritative Qualifier Workspace
* The dedicated route `/admin/tournaments/[id]/qualifier` is the **single authoritative command deck** for all multi-stage operations.
* The "Stages" tab on `/admin/tournaments/[id]` should render a clear high-level banner with an immediate button: `[ Open Qualifier Command Deck ➔ ]` rather than duplicating controls.

### Principle 2: The "State-Driven Next Action" Banner
At the top of the qualifier dashboard, the operator should ALWAYS see an unmistakable guidance banner:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🎯 NEXT OPERATIONAL STEP:                                                   │
│ "Stage 1 (Round of 48) has 4 groups drawn. 12 matches need to be scheduled."│
│ [ Batch Generate 12 Matches Now ➔ ] (Highlighted Primary Action)            │
└─────────────────────────────────────────────────────────────────────────────┘
```

Once matches are generated:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🎯 NEXT OPERATIONAL STEP:                                                   │
│ "Matches are live. 4 of 12 match results entered."                          │
│ [ Open Scorekeeper for Group A - Match 2 ➔ ]                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

Once all matches are completed:
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🎯 NEXT OPERATIONAL STEP:                                                   │
│ "All Stage 1 matches completed. Standings audited with zero cutoff ties."   │
│ [ Preview Advancement to Semi-Finals ➔ ]                                    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Principle 3: Color and Destructive Separation
* **Routine Positive Actions (Blue/Emerald):** `Preview Draw`, `Save Scores`, `Preview Advancement`.
* **Destructive / Reset Actions (Red/Bordered):** `Delete Stage`, `Re-draw Groups`. These are tucked behind secondary dropdowns or require typed confirmation.
