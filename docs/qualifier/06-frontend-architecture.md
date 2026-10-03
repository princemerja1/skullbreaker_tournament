# 06 — Frontend Architecture
## Agent 6: Frontend Architect

---

## 1. File Structure (New + Modified)

```
app/admin/tournaments/[id]/
├── page.tsx                          # MODIFY: Add qualifier tab
├── qualifier/                        # NEW: Qualifier management section
│   ├── page.tsx                      # Stage pipeline overview + manager
│   ├── stage-pipeline-editor.tsx     # Visual stage editor (client component)
│   ├── group-draw-preview.tsx        # Group draw preview modal
│   ├── advancement-preview.tsx       # Advancement preview before promotion
│   └── audit-log-viewer.tsx          # Searchable audit log panel
├── tournament-teams-tab.tsx          # KEEP
├── create-match-form.tsx             # MODIFY: Stage/group selector
├── ...

app/tournaments/[slug]/
├── page.tsx                          # MODIFY: Qualification badges on teams
├── groups/[groupId]/
│   └── page.tsx                      # MODIFY: Enhanced standings with tiebreaker detail
├── leaderboard/
│   ├── page.tsx                      # MODIFY: Multi-group tabs
│   └── leaderboard-view.tsx          # MODIFY: Group filter tabs, bubble badges

components/tournaments/
├── tournament-bracket-view.tsx       # MODIFY: Advancement path highlighting
├── stage-pipeline.tsx                # MODIFY: Active stage indicator
├── qualification-badge.tsx           # NEW: Reusable QUALIFIED/BUBBLE/ELIMINATED badge
├── stage-progress-timeline.tsx       # NEW: Tournament progress indicator
```

---

## 2. Admin Pages

### 2A. Qualifier Pipeline Manager (`/admin/tournaments/[id]/qualifier`)

**Purpose:** Single page to manage the entire qualifier lifecycle for a tournament.

**Layout:**
```
┌─────────────────────────────────────────────────────────────────┐
│  ◄ Back to Tournament   │   QUALIFIER PIPELINE   │  Audit Log  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────┐    ─→    ┌──────────┐    ─→    ┌──────────┐     │
│  │ STAGE 1  │          │ STAGE 2  │          │ STAGE 3  │     │
│  │ Qualifier│          │Semi-Final│          │  Finals  │     │
│  │ ✅ Done  │          │ 🔵 Active│          │ ⏳ Pending│     │
│  │ 4 Groups │          │ 2 Groups │          │ 1 Group  │     │
│  └──────────┘          └──────────┘          └──────────┘     │
│                                                                 │
│  ═══════════════════════════════════════════════════════════════│
│                                                                 │
│  ACTIVE STAGE: Semi-Finals                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Group A (8 teams)        │ Group B (8 teams)            │   │
│  │ ┌──────────────────────┐ │ ┌──────────────────────────┐ │   │
│  │ │ 1. TEAM SOUL    145p │ │ │ 1. GODLIKE        138p   │ │   │
│  │ │ 2. OR Esports   132p │ │ │ 2. BLIND          129p   │ │   │
│  │ │ 3. S8UL         128p │ │ │ 3. ENIGMA         125p   │ │   │
│  │ │ ─── Cutoff ──── (4) ─│ │ │ ─── Cutoff ───── (4) ── │ │   │
│  │ │ 4. TEAM XO      115p │ │ │ 4. OWAIS          118p   │ │   │
│  │ │ 5. TEAM INS      98p │ │ │ 5. HYDRA           95p   │ │   │
│  │ └──────────────────────┘ │ └──────────────────────────┘ │   │
│  │                                                          │   │
│  │ [Preview Advancement]  [Complete Stage]  [Re-Draw Groups]│   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

**Components:**

#### `stage-pipeline-editor.tsx` (Client Component)
- Visual pipeline showing all stages as connected nodes
- Click stage to expand its details (groups, teams, status)
- Add/remove/reorder stages (drag-and-drop via pointer events)
- Per-stage configuration form: name, type, teams_per_group, qualify_count, seeding, carry-forward
- Status indicator per stage: ⏳ Pending, 🎯 Drawing, 🔵 Active, ✅ Complete
- **State management:** `useReducer` for stage list mutations, `useTransition` for async saves

#### `group-draw-preview.tsx` (Client Component)
- Modal overlay showing proposed group assignments
- Teams listed per group with their seed numbers
- "Approve" / "Redo" / "Edit Manually" buttons
- If manual editing: drag-and-drop teams between groups
- Shows team count balance per group
- **Loading state:** Skeleton loader while groups are being calculated
- **Empty state:** "No teams available for group draw"

#### `advancement-preview.tsx` (Client Component)
- Full ranked standings per group with cutoff line highlighted
- Qualification status badges for each team
- Tiebreaker flag warnings (amber alert) if ties exist at cutoff
- "Confirm & Promote" / "Cancel" buttons
- Shows where teams will be placed in the next stage
- **Loading state:** "Calculating rankings..."
- **Error state:** "Failed to compute advancement. Retry?"

#### `audit-log-viewer.tsx` (Client Component)
- Filterable table: by action type, entity, actor, date range
- Expandable rows showing previous_state / new_state diff
- Pagination (50 per page)
- Export to CSV button
- **Empty state:** "No audit events recorded yet."

---

### 2B. Modified: Match Creation Form

**File:** `create-match-form.tsx`

**Changes:**
- Add "Stage" dropdown (populated from tournament_stages)
- Add "Group" dropdown (filtered by selected stage)
- Both are optional (backward compatible with non-multi-stage tournaments)
- When group selected, only show teams assigned to that group in the room slot selector

---

## 3. Public Pages

### 3A. Enhanced Group Standings Page (`/tournaments/[slug]/groups/[groupId]`)

**Modifications:**
- Add `<QualificationBadge />` next to each team name based on rank vs cutoff
- Show tiebreaker detail tooltip on hover (points breakdown)
- Highlight cutoff line with gradient border
- "On the Bubble" indicator for teams within 10% of cutoff threshold
- Stage progress breadcrumb: Tournament → Qualifier → Group A

### 3B. Enhanced Leaderboard (`/tournaments/[slug]/leaderboard`)

**Modifications:**
- Add group filter tabs: [Overall] [Group A] [Group B] [Group C] [Group D]
- When filtering by group, show only that group's teams and that group's match results
- Existing qualification cutoff line logic works per-group
- Add "Stage" selector when tournament has multiple stages

### 3C. Enhanced Bracket View (`tournament-bracket-view.tsx`)

**Modifications:**
- Green glow/border on stage nodes that are completed
- Animated connector lines between stages (showing team flow)
- Click qualified team in completed stage → highlights their position in next stage
- Pulsing indicator on currently active stage

### 3D. New: `<QualificationBadge />` Component

```tsx
interface QualificationBadgeProps {
  rank: number;
  cutoff: number;
  isQualified: boolean | null;
  isDisqualified: boolean;
  isWildcard: boolean;
  compact?: boolean;
}

// Visual states:
// QUALIFIED (rank <= cutoff, is_qualified = true):   Green badge "QUALIFIED"
// ON THE BUBBLE (rank = cutoff or cutoff+1):         Amber badge "ON THE BUBBLE"  
// ELIMINATED (rank > cutoff, is_qualified = false):  Red badge "ELIMINATED"
// DISQUALIFIED:                                       Red strikethrough "DQ"
// WILDCARD:                                           Purple badge "WILDCARD ★"
// PENDING (is_qualified = null):                      Gray badge with rank number
```

### 3E. New: `<StageProgressTimeline />` Component

```tsx
// Horizontal timeline showing tournament stages
// [✅ Qualifier] ─── [🔵 Semi-Finals] ─── [⏳ Finals]
//   Complete            Active               Upcoming

interface StageProgressTimelineProps {
  stages: TournamentStage[];
  compact?: boolean;
}
```

---

## 4. State Management

### Client-Side State

| Component | State Pattern | Reason |
|-----------|--------------|--------|
| Stage Pipeline Editor | `useReducer` + `useTransition` | Complex multi-step mutations |
| Group Draw Preview | `useState` + server action call | Simple: preview data → approve/redo |
| Advancement Preview | `useState` + server action call | Fetch-once, display, confirm |
| Audit Log Viewer | `useState` for filters + paginated fetch | Standard list with filters |
| Leaderboard group tabs | `useState` for selected group | Client-side filtering |

### Server State (RSC)

| Page | Data Loading Pattern |
|------|---------------------|
| Qualifier pipeline page | RSC `async` page.tsx fetches stages + groups + teams in one query |
| Group standings page | RSC page.tsx fetches group data, passes to client component |
| Leaderboard | RSC page.tsx fetches all data, client component handles filtering |

---

## 5. Loading, Error, and Empty States

| Component | Loading | Error | Empty |
|-----------|---------|-------|-------|
| Stage Pipeline Editor | Skeleton stage cards | "Failed to load stages. Retry?" with button | "No stages defined yet. Create your first stage or use a template." |
| Group Draw Preview | Spinner with "Calculating groups..." | "Draw failed: {error}. Try again?" | "No eligible teams available." |
| Advancement Preview | Spinner with "Computing rankings..." | "Ranking failed. Retry?" | (Cannot be empty — blocked by guards) |
| Audit Log | Skeleton table rows | "Failed to load audit logs." | "No events recorded yet." |
| Qualification Badge | — (sync render) | — | Gray "—" |
| Leaderboard tabs | Existing loading spinner | Existing error state | "No results for this group yet." |

---

## 6. Responsive Behavior

| Component | Desktop | Tablet | Mobile |
|-----------|---------|--------|--------|
| Stage Pipeline Editor | Horizontal flow with drag-and-drop | Horizontal scroll | Vertical stack, no drag (tap to expand) |
| Group Draw Preview | 2-column grid of groups | 2-column | Single column, collapsible groups |
| Advancement Preview | Side-by-side groups | Scrollable | Accordion per group |
| Audit Log Viewer | Full table | Horizontally scrollable table | Card layout per event |
| Qualification Badge | Full text "QUALIFIED" | Abbreviated "Q" | Dot indicator |
| Bracket View | Horizontal tree | Horizontal scroll | Horizontal scroll (existing) |
| Group filter tabs | Tab bar | Tab bar | Horizontal scroll tabs |

---

## 7. Accessibility

- All interactive elements have `aria-label` and keyboard navigation
- Qualification badges have `title` tooltips explaining the status
- Color coding always paired with text/icon (not color-only)
- Focus management: modal trap in group draw preview and advancement preview
- Stage pipeline editor: keyboard arrows for navigation, Enter to expand
