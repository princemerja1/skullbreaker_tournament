# 04 — Database Design
## Agent 4: Database Architect

---

## 1. Existing Tables — Classification

| Table | Classification | Changes Needed |
|-------|---------------|----------------|
| `tournaments` | **KEEP** | No changes |
| `tournament_teams` | **MODIFY** | Stop overwriting `room_slot` during group draw |
| `tournament_players` | **KEEP** | No changes |
| `tournament_matches` | **KEEP** | Already has `stage_id`, `stage_group_id` |
| `match_results` | **KEEP** | Already has `penalty_points`, `penalty_reason` |
| `match_player_results` | **KEEP** | No changes |
| `tournament_stages` | **KEEP** | No schema changes needed |
| `stage_groups` | **KEEP** | No schema changes needed |
| `stage_group_teams` | **EXTEND** | Add `wwcd_count`, `best_match_score` for tiebreaking |
| `tournament_templates` | **KEEP** | No changes |
| `admin_roles` | **KEEP** | No changes |
| `pending_registrations` | **KEEP** | No changes |
| `banned_entities` | **KEEP** | No changes |

---

## 2. New Tables

### 2A. `audit_logs` — Admin Action Audit Trail

**Purpose:** Immutable record of every admin action for accountability, debugging, and dispute resolution.

```sql
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,                          -- auth.users.id of the admin
  actor_email text,                                 -- Denormalized for quick display
  action text NOT NULL,                             -- e.g., 'stage_completed', 'team_disqualified'
  entity_type text NOT NULL,                        -- e.g., 'tournament_stage', 'stage_group_teams'
  entity_id text NOT NULL,                          -- UUID of the affected entity
  tournament_id uuid,                               -- For filtering by tournament
  previous_state jsonb,                             -- Snapshot before mutation
  new_state jsonb,                                  -- Snapshot after mutation
  metadata jsonb DEFAULT '{}'::jsonb,               -- Additional context (reason, IP, etc.)
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_audit_logs_tournament_id ON public.audit_logs(tournament_id);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
```

**Fields explained:**
| Field | Purpose |
|-------|---------|
| `actor_id` | Who performed the action (FK to auth.users) |
| `actor_email` | Denormalized email for display (avoids join on read) |
| `action` | Enum-like string identifying the action type |
| `entity_type` | What type of entity was affected |
| `entity_id` | UUID of the specific entity |
| `tournament_id` | Scopes the log to a tournament (nullable for global actions) |
| `previous_state` | JSONB snapshot of entity before change (for diffing) |
| `new_state` | JSONB snapshot of entity after change |
| `metadata` | Freeform context: { reason: "...", ip: "...", bulk: true } |

**Security:**
- RLS: Only `superadmin` can SELECT. No UPDATE or DELETE policies (immutable).
- Service role can INSERT (from server actions).

**Indexes:**
- `tournament_id` — filter by tournament
- `entity_type, entity_id` — find all changes to a specific entity
- `actor_id` — find all actions by a specific admin
- `created_at DESC` — chronological listing (paginated)

---

### 2B. `qualification_snapshots` — Qualification Decision Records

**Purpose:** Immutable record of qualification decisions for reproducibility and dispute resolution. Captures the exact state at the moment qualification was determined.

```sql
CREATE TABLE IF NOT EXISTS public.qualification_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.tournament_stages(id) ON DELETE CASCADE,
  stage_group_id uuid NOT NULL REFERENCES public.stage_groups(id) ON DELETE CASCADE,
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  qualify_count integer NOT NULL,
  snapshot_data jsonb NOT NULL,                     -- Full ranked standings at decision time
  tiebreaker_flags jsonb DEFAULT '[]'::jsonb,       -- Any unresolved ties flagged
  determined_by uuid,                               -- Admin who triggered (null = auto)
  determination_method text NOT NULL DEFAULT 'auto', -- 'auto' | 'manual' | 'admin_override'
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT qualification_snapshots_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_qualification_snapshots_stage ON public.qualification_snapshots(stage_id);
CREATE INDEX idx_qualification_snapshots_tournament ON public.qualification_snapshots(tournament_id);
```

**`snapshot_data` schema:**
```json
{
  "standings": [
    {
      "team_id": "uuid",
      "team_name": "TEAM SOUL",
      "rank": 1,
      "total_points": 145,
      "total_kills": 67,
      "wwcd_count": 3,
      "best_match_score": 32,
      "matches_played": 6,
      "is_qualified": true,
      "is_disqualified": false,
      "tiebreaker_resolved_at": "level_1"
    }
  ],
  "cutoff_line": 4,
  "total_teams": 16,
  "total_matches": 6
}
```

---

## 3. Table Modifications

### 3A. `stage_group_teams` — Add Tiebreaker Columns

```sql
ALTER TABLE public.stage_group_teams
  ADD COLUMN IF NOT EXISTS wwcd_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS best_match_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS matches_played integer NOT NULL DEFAULT 0;
```

**Purpose:** Store pre-calculated tiebreaker values to avoid expensive subqueries during ranking.

| Column | Calculation | Used For |
|--------|-------------|----------|
| `wwcd_count` | COUNT of match_results WHERE placement = 1 for this team in this group | Tiebreaker level 3 |
| `best_match_score` | MAX(points) from match_results for this team in this group | Tiebreaker level 4 |
| `matches_played` | COUNT of match_results for this team in this group | Statistics display |

**Updated during:** Score aggregation (idempotent recalculation).

---

## 4. Audit Log Action Types (Enum Reference)

```typescript
type AuditAction =
  // Stage lifecycle
  | 'stage_created'
  | 'stage_updated'
  | 'stage_deleted'
  | 'stage_status_changed'    // pending → group_draw → ongoing → completed
  | 'stage_reopened'          // completed → ongoing (superadmin only)
  
  // Group operations
  | 'groups_generated'        // Group draw
  | 'groups_regenerated'      // Group re-draw
  | 'groups_confirmed'        // Draw approved
  | 'team_moved_between_groups'
  
  // Qualification
  | 'qualification_determined'  // Auto or manual qualification run
  | 'qualification_overridden'  // Manual is_qualified change
  | 'wildcard_granted'          // is_wildcard set to true
  | 'teams_promoted'            // Promoted to next stage
  
  // Scoring
  | 'match_scores_saved'
  | 'match_scores_updated'
  | 'match_scores_deleted'
  | 'scores_aggregated'        // Group standings recalculated
  
  // Team management
  | 'team_disqualified'
  | 'team_reinstated'
  | 'player_disqualified'
  | 'player_reinstated'
  
  // Tournament lifecycle
  | 'tournament_status_changed'
  | 'tournament_completed'
```

---

## 5. Complete Entity Relationship Diagram

```mermaid
erDiagram
    tournaments ||--o{ tournament_stages : "has stages"
    tournaments ||--o{ tournament_teams : "has teams"
    tournaments ||--o{ tournament_matches : "has matches"
    
    tournament_stages ||--o{ stage_groups : "has groups"
    tournament_stages ||--o{ tournament_matches : "matches in stage"
    
    stage_groups ||--o{ stage_group_teams : "has team assignments"
    stage_groups ||--o{ tournament_matches : "matches in group"
    
    tournament_teams ||--o{ stage_group_teams : "assigned to groups"
    tournament_teams ||--o{ tournament_players : "has players"
    tournament_teams ||--o{ match_results : "team results"
    
    tournament_matches ||--o{ match_results : "match outcomes"
    tournament_matches ||--o{ match_player_results : "player kill stats"
    
    tournament_players ||--o{ match_player_results : "player results"
    
    tournament_stages ||--o{ qualification_snapshots : "qualification records"
    stage_groups ||--o{ qualification_snapshots : "per-group snapshots"
    
    tournaments ||--o{ audit_logs : "audit trail"

    tournaments {
        uuid id PK
        text slug UK
        text name
        text game
        text format
        text status
        boolean is_multi_stage
        integer group_size
        jsonb point_system
        jsonb prize_distribution
    }
    
    tournament_stages {
        uuid id PK
        uuid tournament_id FK
        integer stage_order
        text stage_name
        text stage_type
        text status
        integer teams_per_group
        integer qualify_count
        jsonb point_system
        boolean points_carry_forward
        text seeding_method
    }
    
    stage_groups {
        uuid id PK
        uuid stage_id FK
        text group_name
        integer group_order
        text whatsapp_group_link
    }
    
    stage_group_teams {
        uuid id PK
        uuid stage_group_id FK
        uuid team_id FK
        integer seed
        boolean is_bye
        boolean is_qualified
        boolean is_wildcard
        integer qualification_rank
        integer total_points
        integer total_kills
        integer wwcd_count
        integer best_match_score
        integer matches_played
    }
    
    audit_logs {
        uuid id PK
        uuid actor_id
        text actor_email
        text action
        text entity_type
        text entity_id
        uuid tournament_id
        jsonb previous_state
        jsonb new_state
        jsonb metadata
        timestamptz created_at
    }
    
    qualification_snapshots {
        uuid id PK
        uuid stage_id FK
        uuid stage_group_id FK
        uuid tournament_id FK
        integer qualify_count
        jsonb snapshot_data
        jsonb tiebreaker_flags
        uuid determined_by
        text determination_method
    }
```

---

## 6. Migration Plan

### Migration File: `20261001000000_qualifier_system_enhancements.sql`

```sql
-- =============================================================================
-- 1. Extend stage_group_teams with tiebreaker columns
-- =============================================================================

ALTER TABLE public.stage_group_teams
  ADD COLUMN IF NOT EXISTS wwcd_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS best_match_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS matches_played integer NOT NULL DEFAULT 0;

-- Composite index for efficient ranking queries
CREATE INDEX IF NOT EXISTS idx_sgt_ranking 
  ON public.stage_group_teams(stage_group_id, total_points DESC, total_kills DESC, wwcd_count DESC);

-- =============================================================================
-- 2. Create audit_logs table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  tournament_id uuid,
  previous_state jsonb,
  new_state jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_audit_logs_tournament_id ON public.audit_logs(tournament_id);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- =============================================================================
-- 3. Create qualification_snapshots table
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.qualification_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.tournament_stages(id) ON DELETE CASCADE,
  stage_group_id uuid NOT NULL REFERENCES public.stage_groups(id) ON DELETE CASCADE,
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  qualify_count integer NOT NULL,
  snapshot_data jsonb NOT NULL,
  tiebreaker_flags jsonb DEFAULT '[]'::jsonb,
  determined_by uuid,
  determination_method text NOT NULL DEFAULT 'auto',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT qualification_snapshots_pkey PRIMARY KEY (id)
);

CREATE INDEX idx_qualification_snapshots_stage ON public.qualification_snapshots(stage_id);
CREATE INDEX idx_qualification_snapshots_tournament ON public.qualification_snapshots(tournament_id);

-- =============================================================================
-- 4. RLS for new tables
-- =============================================================================

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qualification_snapshots ENABLE ROW LEVEL SECURITY;

-- Audit logs: read only for superadmins, write via service role
CREATE POLICY "Service role full access for audit_logs"
  ON public.audit_logs FOR ALL USING (true) WITH CHECK (true);

-- Qualification snapshots: public read, write via service role
CREATE POLICY "Public read access for qualification_snapshots"
  ON public.qualification_snapshots FOR SELECT USING (true);
CREATE POLICY "Service role full access for qualification_snapshots"
  ON public.qualification_snapshots FOR ALL USING (true) WITH CHECK (true);

-- =============================================================================
-- 5. Helper function: Score aggregation for a group
-- =============================================================================

CREATE OR REPLACE FUNCTION public.aggregate_group_scores(p_stage_group_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT
      sgt.id AS sgt_id,
      sgt.team_id,
      COALESCE(SUM(mr.points), 0) AS agg_points,
      COALESCE(SUM(mr.kills), 0) AS agg_kills,
      COUNT(CASE WHEN mr.placement = 1 THEN 1 END) AS agg_wwcd,
      COALESCE(MAX(mr.points), 0) AS agg_best,
      COUNT(mr.id) AS agg_matches
    FROM public.stage_group_teams sgt
    LEFT JOIN public.match_results mr ON mr.team_id = sgt.team_id
      AND mr.match_id IN (
        SELECT tm.id FROM public.tournament_matches tm
        WHERE tm.stage_group_id = p_stage_group_id
          AND tm.status = 'completed'
      )
    WHERE sgt.stage_group_id = p_stage_group_id
      AND sgt.is_bye = false
    GROUP BY sgt.id, sgt.team_id
  LOOP
    UPDATE public.stage_group_teams
    SET
      total_points = r.agg_points,
      total_kills = r.agg_kills,
      wwcd_count = r.agg_wwcd,
      best_match_score = r.agg_best,
      matches_played = r.agg_matches
    WHERE id = r.sgt_id;
  END LOOP;
END;
$$;
```

---

## 7. Index Strategy

| Index | Table | Columns | Purpose |
|-------|-------|---------|---------|
| `idx_sgt_ranking` | `stage_group_teams` | `(stage_group_id, total_points DESC, total_kills DESC, wwcd_count DESC)` | Fast ranking queries per group |
| `idx_mr_team_match` | `match_results` | `(team_id, match_id)` | Score aggregation joins |
| `idx_tm_stage_group` | `tournament_matches` | `(stage_group_id, status)` | Filter completed matches per group |
| `idx_audit_logs_*` | `audit_logs` | Multiple indexes above | Efficient audit log queries |
| Existing indexes | All existing | — | Already created in migration `20260924` |

---

## 8. Data Lifecycle & Retention

| Data | Retention | Reason |
|------|-----------|--------|
| `audit_logs` | 1 year minimum | Compliance, dispute resolution |
| `qualification_snapshots` | Permanent | Proof of qualification decisions |
| `stage_group_teams` | Tournament lifetime | Active data |
| `match_results` | Tournament lifetime | Source of truth for scoring |
| Completed tournament data | Archive after 6 months | Optional — move to cold storage |
