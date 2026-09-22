-- ============================================================================
-- RLS Hardening Migration: Enable Row Level Security on ALL tables
-- ============================================================================
-- IMPORTANT: Review this migration before running against production.
--
-- Design Principles:
--   1. Every table gets RLS enabled (if not already).
--   2. The service_role key bypasses RLS, so all server actions (which use
--      createServiceClient()) continue to work unchanged.
--   3. Public-facing data gets SELECT for anon + authenticated roles.
--   4. Writes via anon/authenticated are locked down (only service role can write)
--      EXCEPT where users legitimately need to insert/update their own rows.
--   5. Sensitive tables (admin_roles, pending_registrations, contact_messages)
--      have tighter read policies.
-- ============================================================================

BEGIN;

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. admin_roles — users can only read their own role
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
-- Policy already exists from 20260708101500_drop_notifications.sql:
--   "Allow users to read their own admin role" FOR SELECT USING (auth.uid() = user_id)
-- No INSERT/UPDATE/DELETE for non-service-role clients.

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. tournaments — public read, admin-only write
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read tournaments"
  ON public.tournaments FOR SELECT
  USING (true);

-- No INSERT/UPDATE/DELETE policies: only service_role can mutate.

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. tournament_teams — public read, owner can read sensitive fields via RLS
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.tournament_teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read tournament teams"
  ON public.tournament_teams FOR SELECT
  USING (true);

-- Allow authenticated users to INSERT their own team (registration flow).
-- The user_id must match the caller's auth.uid().
CREATE POLICY "Users can register their own team"
  ON public.tournament_teams FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- No UPDATE/DELETE for non-service-role clients.

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. tournament_players — public read
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.tournament_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read tournament players"
  ON public.tournament_players FOR SELECT
  USING (true);

-- Allow team captains to manage their own players
CREATE POLICY "Team captains can insert players"
  ON public.tournament_players FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tournament_teams tt
      WHERE tt.id = tournament_team_id AND tt.user_id = auth.uid()
    )
  );

CREATE POLICY "Team captains can update their players"
  ON public.tournament_players FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tournament_teams tt
      WHERE tt.id = tournament_team_id AND tt.user_id = auth.uid()
    )
  );

CREATE POLICY "Team captains can delete their players"
  ON public.tournament_players FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.tournament_teams tt
      WHERE tt.id = tournament_team_id AND tt.user_id = auth.uid()
    )
  );

-- ──────────────────────────────────────────────────────────────────────────────
-- 5. tournament_matches — public read (room_id/room_pass visible by design)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.tournament_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read tournament matches"
  ON public.tournament_matches FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 6. match_results — public read (leaderboard data)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read match results"
  ON public.match_results FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 7. match_player_results — public read (player stats)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.match_player_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read match player results"
  ON public.match_player_results FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 8. content — public read (news, blogs, videos)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read content"
  ON public.content FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 9. org_teams — public read (roster pages)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.org_teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read org teams"
  ON public.org_teams FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 10. org_players — public read (roster/creator pages)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.org_players ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read org players"
  ON public.org_players FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 11. sponsors — public read (displayed on site)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read sponsors"
  ON public.sponsors FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 12. careers — public read (careers page)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.careers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read careers"
  ON public.careers FOR SELECT
  USING (true);

-- ──────────────────────────────────────────────────────────────────────────────
-- 13. contact_messages — anyone can INSERT (contact form), only service_role reads
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a contact message"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

-- No SELECT policy: only service_role (admin dashboard) can read messages.

-- ──────────────────────────────────────────────────────────────────────────────
-- 14. pending_registrations — service_role only (temporary holding table)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.pending_registrations ENABLE ROW LEVEL SECURITY;

-- No policies: fully locked to service_role only.
-- The registration API uses createServiceClient() for all operations.

-- ──────────────────────────────────────────────────────────────────────────────
-- 15. org_audit_log — service_role only (admin audit trail)
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.org_audit_log ENABLE ROW LEVEL SECURITY;

-- Org admins can read audit logs for their own org
CREATE POLICY "Org admins can read own org audit logs"
  ON public.org_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.org_admin_roles oar
      WHERE oar.user_id = auth.uid() AND oar.org_id = org_audit_log.org_id
    )
  );

COMMIT;
