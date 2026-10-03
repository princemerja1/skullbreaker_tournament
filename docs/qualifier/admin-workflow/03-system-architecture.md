# 03 — System Architecture
## Agent 3: System Architect

---

## 1. Technology Stack (Existing — KEEP)

| Layer | Technology | Status |
|-------|-----------|--------|
| **Frontend** | Next.js 16.2.7 (App Router, RSC) | KEEP |
| **UI** | React 19 + Tailwind CSS 4 + Lucide Icons | KEEP |
| **Animation** | GSAP 3.15 + Framer Motion 12 | KEEP |
| **Forms** | React Hook Form 7 + Zod 4 validation | KEEP |
| **Database** | Supabase (PostgreSQL 15) | KEEP |
| **Auth** | Supabase Auth (JWT cookies via @supabase/ssr) | KEEP |
| **Storage** | Supabase Storage (team-logos bucket) | KEEP |
| **Hosting** | Vercel (serverless) | KEEP |
| **DNS/CDN** | Cloudflare | KEEP |
| **Payments** | Razorpay (legacy) / PhonePe | KEEP |

---

## 2. Architecture Overview

```
┌───────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js 16)                  │
│  ┌───────────────────┐  ┌────────────────┐  ┌──────────────┐ │
│  │ Public Pages (RSC) │  │ Admin Dashboard │  │ API Routes   │ │
│  │ /tournaments/[slug]│  │ /admin/         │  │ /api/admin/  │ │
│  │ /leaderboard       │  │ Client Components│ │ /api/register│ │
│  │ /groups/[groupId]  │  │ with mutations  │  │              │ │
│  └────────┬──────────┘  └────────┬───────┘  └──────┬───────┘ │
│           │ RSC data loading      │ Server Actions   │ REST    │
└───────────┴──────────────────────┴──────────────────┴─────────┘
                           │
                    ┌──────┴──────┐
                    │  Middleware   │ (auth redirect, admin guard)
                    └──────┬──────┘
                           │
┌──────────────────────────┴────────────────────────────────────┐
│                    SERVER ACTIONS LAYER                        │
│  ┌─────────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │ stage-actions.ts │  │ v2-admin.ts  │  │ auth-actions.ts  │ │
│  │ (Stage CRUD,     │  │ (Match CRUD, │  │ (Login, Logout)  │ │
│  │  Group Draw,     │  │  Score Entry, │  │                  │ │
│  │  Qualification,  │  │  Teams CRUD)  │  │                  │ │
│  │  Promotion)      │  │              │  │                  │ │
│  └────────┬────────┘  └──────┬───────┘  └──────────────────┘ │
│           │                   │                                │
│  ┌────────┴───────────────────┴──────────────────────────────┐│
│  │              NEW: qualifier-engine.ts                      ││
│  │  Score Aggregation │ Tie-Breaking │ Qualification Logic    ││
│  │  Audit Logging     │ State Machine Validation              ││
│  └───────────────────────────────────────────────────────────┘│
└──────────────────────────┬────────────────────────────────────┘
                           │
┌──────────────────────────┴────────────────────────────────────┐
│                    DATA LAYER (Supabase)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐│
│  │  PostgreSQL   │  │  Supabase    │  │  Supabase Storage    ││
│  │  (Tables,     │  │  Auth        │  │  (team-logos)        ││
│  │   RLS,        │  │  (JWT, SSR)  │  │                      ││
│  │   Indexes,    │  │              │  │                      ││
│  │   Functions)  │  │              │  │                      ││
│  └──────────────┘  └──────────────┘  └──────────────────────┘│
└───────────────────────────────────────────────────────────────┘
```

---

## 3. New Modules to Create

### 3A. `lib/qualifier-engine.ts` — Core Qualifier Engine (NEW)

**Purpose:** Central module containing all qualifier business logic, extracted from and extending `stage-actions.ts`.

**Responsibilities:**
- Score aggregation (idempotent full recalculation)
- Tie-breaking cascade
- Qualification determination
- State machine transition validation
- Points carry-forward calculation

**Design principle:** Pure functions where possible. All DB access via dependency injection (Supabase client passed as parameter).

```typescript
// Proposed interface
export function aggregateGroupScores(supabase, groupId: string): Promise<GroupStandings>
export function applyTieBreakers(standings: TeamStanding[]): TeamStanding[]
export function determineQualification(standings: TeamStanding[], qualifyCount: number): QualificationResult
export function validateStageTransition(from: StageStatus, to: StageStatus): boolean
export function calculateCarryForwardPoints(teamId: string, stageId: string): Promise<CarryForwardData>
```

---

### 3B. `lib/audit-log.ts` — Audit Logging (NEW)

**Purpose:** Record all admin mutations in a queryable audit table.

```typescript
export async function logAuditEvent(params: {
  actorId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  previousState?: Record<string, unknown>;
  newState?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}): Promise<void>
```

**Design:** Fire-and-forget (non-blocking). Uses Supabase service client. Never fails the parent operation if audit write fails (log error, continue).

---

### 3C. `app/admin/tournaments/[id]/qualifier/` — Admin Qualifier UI (NEW)

**Purpose:** Dedicated admin tab/page for qualifier pipeline management.

**Components:**
- `stage-pipeline-editor.tsx` — Visual stage editor with drag-and-drop
- `group-draw-preview.tsx` — Preview and approve group assignments
- `advancement-preview.tsx` — Preview qualification results before committing
- `audit-log-viewer.tsx` — Searchable admin action log

---

### 3D. Score Aggregation Trigger Hook (NEW)

**Location:** Called from `v2-admin.ts` after score save operations.

**Design decision:** NOT a database trigger, NOT a Supabase Edge Function. Instead, a server-side function called explicitly after score mutations.

**Rationale:**
- Supabase database triggers require additional infrastructure and are harder to debug
- Edge Functions add deployment complexity
- Server-side call is simpler, more debuggable, and sufficient for this scale
- Can be upgraded to a DB trigger later if needed

---

## 4. Data Flow Diagrams

### 4A. Score Save → Aggregation Flow

```
Admin saves match scores
         │
         ▼
v2-admin.ts: saveMatchScores()
         │
         ├──→ INSERT/UPDATE match_results
         │
         ├──→ INSERT/UPDATE match_player_results
         │
         └──→ qualifier-engine.ts: aggregateGroupScores(groupId)
                    │
                    ├──→ SELECT SUM(points), SUM(kills) FROM match_results
                    │    WHERE match.stage_group_id = groupId
                    │    GROUP BY team_id
                    │
                    ├──→ UPDATE stage_group_teams SET total_points, total_kills
                    │
                    ├──→ applyTieBreakers(standings)
                    │
                    └──→ RETURN updated standings (for UI)
```

### 4B. Stage Completion Flow

```
Admin clicks "Complete Stage"
         │
         ▼
stage-actions.ts: completeStage()
         │
         ├──→ validateStageTransition("ongoing" → "completed")
         │
         ├──→ qualifier-engine.ts: determineQualification(groupId, qualifyCount)
         │         │
         │         ├──→ aggregateGroupScores (final recalculation)
         │         ├──→ applyTieBreakers
         │         ├──→ Flag unresolvable ties (if any)
         │         └──→ UPDATE stage_group_teams.is_qualified, qualification_rank
         │
         ├──→ promoteQualifiedTeams(currentStageId, nextStageId)
         │         │
         │         ├──→ Collect qualified teams
         │         ├──→ Apply carry-forward points (if enabled)
         │         ├──→ Generate next stage groups
         │         └──→ INSERT stage_group_teams for next stage
         │
         ├──→ audit-log.ts: logAuditEvent("stage_completed", ...)
         │
         ├──→ Send notifications (qualification/elimination)
         │
         └──→ revalidatePath / revalidateTag
```

---

## 5. Authentication & Authorization

### Existing Model (KEEP)

| Role | Capabilities | Guard |
|------|-------------|-------|
| `superadmin` | All operations | `requirePlatformAdmin()` |
| `tournament_admin` | Tournament CRUD, match scoring, stage management | `requirePlatformAdmin()` |
| `content_manager` | Content/news CRUD | `requirePlatformAdmin(['content_manager', 'superadmin'])` |
| Anonymous (public) | Read tournaments, leaderboards, groups | Supabase RLS (SELECT) |
| Authenticated user | Register for tournaments, view own registrations | Supabase Auth + RLS |

### New Authorization Rules for Qualifier

| Action | Required Role | Additional Guard |
|--------|--------------|-----------------|
| Create/edit stages | `superadmin`, `tournament_admin` | Must own tournament (org context) |
| Generate group draw | `superadmin`, `tournament_admin` | Stage must be in `pending` status |
| Approve group draw | `superadmin`, `tournament_admin` | Stage must be in `group_draw` status |
| Complete stage | `superadmin`, `tournament_admin` | Stage must be in `ongoing` status |
| Reopen completed stage | `superadmin` only | Requires audit log entry with reason |
| Manual qualification override | `superadmin`, `tournament_admin` | Audit logged |
| View audit log | `superadmin` | — |

---

## 6. Caching Strategy

### Current (KEEP)
- `cached-queries.ts` uses Next.js `unstable_cache` with tag-based revalidation
- Tags: `tournament_{id}_stages`, `tournament_{slug}`
- Revalidation via `revalidatePath` and `purgeCacheTag`

### New Cache Tags for Qualifier
| Tag | Invalidated By |
|-----|----------------|
| `tournament_{id}_stages` | Stage CRUD, group draw, stage status change |
| `tournament_{id}_group_{groupId}_standings` | Score save, aggregation |
| `tournament_{id}_qualification` | Qualification determination, manual override |
| `tournament_{id}_audit` | Any audit event (admin log viewer) |

---

## 7. Realtime Considerations

### Current State
- No WebSocket/Realtime subscriptions in use
- All data is fetched via RSC or client-side fetch with manual refresh

### Recommendation for Qualifier Phase
- **Do NOT add Supabase Realtime yet** — polling via `revalidatePath` is sufficient for admin operations
- Public leaderboard already works with page refresh
- If live spectator experience becomes a priority later, add Supabase Realtime channel for `match_results` table changes

---

## 8. Error Handling Strategy

| Layer | Strategy |
|-------|----------|
| Server Actions | `throw new Error(message)` — caught by React error boundaries |
| API Routes | Return `{ error: string }` with appropriate HTTP status |
| Database operations | Check `error` on every Supabase response, throw descriptive errors |
| Audit logging | Never fails the parent operation — log error and continue |
| Score aggregation | Wrapped in try/catch — if aggregation fails, scores are still saved but admin gets a warning |

---

## 9. Performance Targets

| Operation | Target | Current Bottleneck |
|-----------|--------|-------------------|
| Group draw generation | < 2s for 200 teams | None (in-memory shuffle) |
| Score aggregation | < 1s per group (16 teams × 6 matches) | DB queries (add indexes) |
| Qualification determination | < 500ms per stage | In-memory sort after aggregation |
| Stage completion + promotion | < 5s total | Sequential DB writes (acceptable) |
| Leaderboard page load | < 800ms | RSC with cached queries |
| Admin audit log page | < 1s | Paginated query with index |
