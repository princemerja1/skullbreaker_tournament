-- Qualifier System Enhancements
-- Migration: 20261001000000_qualifier_system_enhancements.sql
-- Implements Task: QUAL-DB-001

-- =============================================================================
-- 1. Extend stage_group_teams with tiebreaker and tracking columns
-- =============================================================================

ALTER TABLE public.stage_group_teams
  ADD COLUMN IF NOT EXISTS wwcd_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS best_match_score integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS matches_played integer NOT NULL DEFAULT 0;

-- Composite index for efficient ranking queries per group
CREATE INDEX IF NOT EXISTS idx_sgt_ranking 
  ON public.stage_group_teams(stage_group_id, total_points DESC, total_kills DESC, wwcd_count DESC);

-- =============================================================================
-- 2. Create audit_logs table (Service-role only RLS for security)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  previous_state jsonb,
  new_state jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_tournament_id ON public.audit_logs(tournament_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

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

CREATE INDEX IF NOT EXISTS idx_qualification_snapshots_stage ON public.qualification_snapshots(stage_id);
CREATE INDEX IF NOT EXISTS idx_qualification_snapshots_group ON public.qualification_snapshots(stage_group_id);
CREATE INDEX IF NOT EXISTS idx_qualification_snapshots_tournament ON public.qualification_snapshots(tournament_id);

-- =============================================================================
-- 4. RLS for new tables
-- =============================================================================

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qualification_snapshots ENABLE ROW LEVEL SECURITY;

-- Audit logs: Service-role only (admins view through server actions with adminGuard)
DROP POLICY IF EXISTS "Service role full access for audit_logs" ON public.audit_logs;
CREATE POLICY "Service role full access for audit_logs"
  ON public.audit_logs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Qualification snapshots: Public read access, service role write access
DROP POLICY IF EXISTS "Public read access for qualification_snapshots" ON public.qualification_snapshots;
CREATE POLICY "Public read access for qualification_snapshots"
  ON public.qualification_snapshots FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role full access for qualification_snapshots" ON public.qualification_snapshots;
CREATE POLICY "Service role full access for qualification_snapshots"
  ON public.qualification_snapshots FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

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
      COALESCE(SUM(mr.points), 0)::integer AS agg_points,
      COALESCE(SUM(mr.kills), 0)::integer AS agg_kills,
      COUNT(CASE WHEN mr.placement = 1 THEN 1 END)::integer AS agg_wwcd,
      COALESCE(MAX(mr.points), 0)::integer AS agg_best,
      COUNT(mr.id)::integer AS agg_matches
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
