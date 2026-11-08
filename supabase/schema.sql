-- =============================================================================
-- AUTHORITATIVE DATABASE SCHEMA - SKULLBREAKER TOURNAMENT PLATFORM
-- Generated systematically from all chronological versioned migrations
-- Source of Truth Directory: supabase/migrations/
-- =============================================================================
-- Prerequisites: PostgreSQL 14+ or Supabase instance with pgcrypto / uuid-ossp
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- Migration [1/16]: 20260701000000_init_schema.sql
-- -----------------------------------------------------------------------------
CREATE TABLE public.admin_roles (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role = ANY (ARRAY['superadmin'::text, 'tournament_admin'::text, 'content_manager'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT admin_roles_pkey PRIMARY KEY (id),
  CONSTRAINT admin_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.org_teams (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  game text NOT NULL,
  description text,
  cover_image_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT org_teams_pkey PRIMARY KEY (id)
);
CREATE TABLE public.org_players (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  team_id uuid,
  ign text NOT NULL,
  real_name text,
  role text,
  social_links jsonb DEFAULT '{}'::jsonb,
  photo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT org_players_pkey PRIMARY KEY (id),
  CONSTRAINT org_players_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.org_teams(id)
);
CREATE TABLE public.sponsors (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  logo_url text,
  website_url text,
  tier text DEFAULT 'partner'::text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT sponsors_pkey PRIMARY KEY (id)
);
CREATE TABLE public.content (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  type text NOT NULL CHECK (type = ANY (ARRAY['video'::text, 'blog'::text, 'news'::text])),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content text,
  thumbnail_url text,
  author text,
  published_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT content_pkey PRIMARY KEY (id)
);
CREATE TABLE public.careers (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  department text,
  location text,
  description text,
  is_open boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT careers_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tournaments (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  game text NOT NULL DEFAULT 'bgmi'::text,
  format text NOT NULL DEFAULT 'points'::text CHECK (format = ANY (ARRAY['points'::text, 'knockout'::text])),
  registration_prefix text NOT NULL DEFAULT 'TRN'::text,
  registration_seq integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'upcoming'::text CHECK (status = ANY (ARRAY['upcoming'::text, 'registration'::text, 'ongoing'::text, 'completed'::text])),
  entry_fee integer NOT NULL DEFAULT 0,
  prize_pool text,
  max_teams integer NOT NULL,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  banner_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  description text,
  point_system jsonb DEFAULT '{"placement": {"1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4, "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1}, "kill_points": 1}'::jsonb,
  prize_distribution jsonb DEFAULT '{}'::jsonb,
  whatsapp_group_link text,
  is_multiple_days boolean NOT NULL DEFAULT false,
  auto_verify boolean NOT NULL DEFAULT true,
  CONSTRAINT tournaments_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tournament_teams (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid NOT NULL,
  registration_id text NOT NULL UNIQUE,
  user_id uuid,
  team_name text NOT NULL,
  logo_url text NOT NULL,
  captain_name text NOT NULL,
  whatsapp text NOT NULL,
  payment_status text NOT NULL DEFAULT 'pending'::text CHECK (payment_status = ANY (ARRAY['pending'::text, 'verified'::text, 'rejected'::text])),
  transaction_id text UNIQUE,
  payment_screenshot_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  room_slot integer,
  CONSTRAINT tournament_teams_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_teams_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id)
);
CREATE TABLE public.tournament_players (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_team_id uuid NOT NULL,
  player_name text NOT NULL,
  is_substitute boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tournament_players_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_players_tournament_team_id_fkey FOREIGN KEY (tournament_team_id) REFERENCES public.tournament_teams(id)
);
CREATE TABLE public.tournament_matches (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid NOT NULL,
  round_name text NOT NULL,
  map_name text NOT NULL,
  scheduled_time timestamp with time zone,
  room_id text,
  room_pass text,
  next_match_id uuid,
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'completed'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  match_day integer NOT NULL DEFAULT 1,
  CONSTRAINT tournament_matches_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_matches_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id),
  CONSTRAINT tournament_matches_next_match_id_fkey FOREIGN KEY (next_match_id) REFERENCES public.tournament_matches(id)
);
CREATE TABLE public.match_results (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  match_id uuid NOT NULL,
  team_id uuid NOT NULL,
  kills integer NOT NULL DEFAULT 0,
  placement integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 0,
  score integer NOT NULL DEFAULT 0,
  is_winner boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT match_results_pkey PRIMARY KEY (id),
  CONSTRAINT match_results_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.tournament_matches(id),
  CONSTRAINT match_results_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.tournament_teams(id)
);
CREATE TABLE public.pending_registrations (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid,
  transaction_id text UNIQUE,
  team_name text NOT NULL,
  payload jsonb NOT NULL,
  logo_url text NOT NULL,
  payment_screenshot_url text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '00:30:00'::interval),
  CONSTRAINT pending_registrations_pkey PRIMARY KEY (id),
  CONSTRAINT pending_registrations_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id)
);
CREATE TABLE public.contact_messages (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread'::text CHECK (status = ANY (ARRAY['unread'::text, 'read'::text, 'resolved'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT contact_messages_pkey PRIMARY KEY (id)
);
CREATE TABLE public.match_player_results (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  match_id uuid,
  team_id uuid,
  player_id uuid,
  kills integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT match_player_results_pkey PRIMARY KEY (id),
  CONSTRAINT match_player_results_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.tournament_matches(id),
  CONSTRAINT match_player_results_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.tournament_teams(id),
  CONSTRAINT match_player_results_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.tournament_players(id)
);

-- -----------------------------------------------------------------------------
-- Migration [2/16]: 20260706074910_add_auto_verify.sql
-- -----------------------------------------------------------------------------
ALTER TABLE public.tournaments 
ADD COLUMN IF NOT EXISTS auto_verify BOOLEAN NOT NULL DEFAULT true;

-- -----------------------------------------------------------------------------
-- Migration [3/16]: 20260708101500_drop_notifications.sql
-- -----------------------------------------------------------------------------
-- Drop notifications table
DROP TABLE IF EXISTS public.notifications CASCADE;

-- Ensure the select policy on admin_roles exists
DROP POLICY IF EXISTS "Allow users to read their own admin role" ON public.admin_roles;
CREATE POLICY "Allow users to read their own admin role" ON public.admin_roles
  FOR SELECT USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Migration [4/16]: 20260729000000_disqualify_and_ban.sql
-- -----------------------------------------------------------------------------
-- Migration: Add Disqualify and Ban System Tables & Columns

-- 1. Create banned_entities table
CREATE TABLE IF NOT EXISTS public.banned_entities (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type = ANY (ARRAY['user_id'::text, 'whatsapp'::text, 'player_ign'::text, 'team_name'::text])),
  entity_value text NOT NULL,
  game text NOT NULL DEFAULT 'ALL'::text,
  reason text NOT NULL,
  evidence_url text,
  ban_type text NOT NULL DEFAULT 'permanent'::text CHECK (ban_type = ANY (ARRAY['temporary'::text, 'permanent'::text])),
  expires_at timestamp with time zone,
  banned_by uuid,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT banned_entities_pkey PRIMARY KEY (id)
);

-- Index for fast registration checks
CREATE INDEX IF NOT EXISTS idx_banned_entities_type_val ON public.banned_entities (entity_type, entity_value) WHERE is_active = true;

-- 2. Add disqualification columns to tournament_teams
ALTER TABLE public.tournament_teams 
  ADD COLUMN IF NOT EXISTS is_disqualified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS disqualification_reason text,
  ADD COLUMN IF NOT EXISTS disqualified_at timestamp with time zone;

-- 3. Add disqualification columns to tournament_players
ALTER TABLE public.tournament_players 
  ADD COLUMN IF NOT EXISTS is_disqualified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS disqualification_reason text,
  ADD COLUMN IF NOT EXISTS disqualified_at timestamp with time zone;

-- 4. Enable RLS or permissions if needed
ALTER TABLE public.banned_entities ENABLE ROW LEVEL SECURITY;

-- Allow read/write to service role and authenticated admins
CREATE POLICY "Allow all access to service role" ON public.banned_entities
  FOR ALL USING (true) WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- Migration [5/16]: 20260730000000_add_match_penalties.sql
-- -----------------------------------------------------------------------------
-- Migration: Add penalty_points and penalty_reason to match_results

ALTER TABLE public.match_results
ADD COLUMN IF NOT EXISTS penalty_points integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS penalty_reason text;

-- -----------------------------------------------------------------------------
-- Migration [6/16]: 20260804000000_add_free_slot_details.sql
-- -----------------------------------------------------------------------------
-- Migration: Add free slot claim details to tournament_teams

ALTER TABLE public.tournament_teams
ADD COLUMN IF NOT EXISTS has_free_slot boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS free_slot_discount numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS net_fee numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS free_slot_source_tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL;

-- -----------------------------------------------------------------------------
-- Migration [7/16]: 20260805000000_multi_tenant_orgs.sql
-- -----------------------------------------------------------------------------
-- Multi-Tenant Organizations Schema Migration

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  favicon_url text,
  primary_color text DEFAULT '#ef4444',
  accent_color text DEFAULT '#f97316',
  dark_bg_color text DEFAULT '#09090b',
  banner_url text,
  tagline text,
  contact_email text,
  contact_phone text,
  website_url text,
  payment_upi_id text,
  payment_qr_url text,
  social_links jsonb DEFAULT '{}'::jsonb,
  deal_status text NOT NULL DEFAULT 'pending' CHECK (deal_status IN ('pending', 'active', 'suspended', 'expired')),
  deal_notes text,
  features jsonb DEFAULT '{
    "obs_overlays": false,
    "custom_branding": true,
    "live_streaming": true,
    "ban_system": true,
    "max_tournaments": 10,
    "max_teams_per_tournament": 100
  }'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizations_pkey PRIMARY KEY (id)
);

-- Safely add columns if organizations table already exists
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS payment_upi_id text,
  ADD COLUMN IF NOT EXISTS payment_qr_url text;

CREATE TABLE IF NOT EXISTS public.org_admin_roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  role text NOT NULL DEFAULT 'org_admin' CHECK (role IN ('org_owner', 'org_admin', 'org_moderator')),
  invited_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_admin_roles_pkey PRIMARY KEY (id),
  CONSTRAINT org_admin_roles_unique UNIQUE (org_id, user_id)
);

ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tournaments_org_id ON public.tournaments(org_id);

CREATE TABLE IF NOT EXISTS public.org_audit_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_audit_log_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_org_audit_log_org_id ON public.org_audit_log(org_id);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_admin_roles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'org_admins_read_own_org') THEN
    CREATE POLICY "org_admins_read_own_org" ON public.organizations
      FOR SELECT USING (
        id IN (SELECT org_id FROM public.org_admin_roles WHERE user_id = auth.uid())
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'org_admins_read_own_roles') THEN
    CREATE POLICY "org_admins_read_own_roles" ON public.org_admin_roles
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- Migration [8/16]: 20260819000000_org_policies.sql
-- -----------------------------------------------------------------------------
-- Org Policies Migration

CREATE TABLE IF NOT EXISTS public.org_policies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  policy_type text NOT NULL CHECK (policy_type IN ('rules', 'anti_cheat', 'terms', 'privacy', 'refund')),
  use_custom boolean NOT NULL DEFAULT false,
  title text,
  content text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id),
  CONSTRAINT org_policies_pkey PRIMARY KEY (id),
  CONSTRAINT org_policies_unique UNIQUE (org_id, policy_type)
);

ALTER TABLE public.org_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read org policies" ON public.org_policies
  FOR SELECT USING (true);

CREATE POLICY "Org admins can manage policies" ON public.org_policies
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.org_admin_roles
      WHERE org_admin_roles.org_id = org_policies.org_id
      AND org_admin_roles.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- Migration [9/16]: 20260820000000_super_admin_deals_enhancements.sql
-- -----------------------------------------------------------------------------
-- Super Admin Deals & Organization Enhancements Migration

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS deal_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS commission_rate numeric(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS billing_cycle text DEFAULT 'free' CHECK (billing_cycle IN ('free', 'monthly', 'annual', 'rev_share', 'custom')),
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

-- Ensure standard features format
UPDATE public.organizations
SET features = jsonb_build_object(
  'obs_overlays', COALESCE((features->>'obs_overlays')::boolean, false),
  'custom_branding', COALESCE((features->>'custom_branding')::boolean, true),
  'live_streaming', COALESCE((features->>'live_streaming')::boolean, true),
  'ban_system', COALESCE((features->>'ban_system')::boolean, true),
  'custom_domain', COALESCE((features->>'custom_domain')::boolean, false),
  'max_tournaments', COALESCE((features->>'max_tournaments')::int, 10),
  'max_teams_per_tournament', COALESCE((features->>'max_teams_per_tournament')::int, 100)
)
WHERE features IS NOT NULL;

-- -----------------------------------------------------------------------------
-- Migration [10/16]: 20260821000000_org_prepaid_system.sql
-- -----------------------------------------------------------------------------
-- Org Prepaid Business Model & Wallets Migration

CREATE TABLE IF NOT EXISTS public.org_wallets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE UNIQUE,
  tournament_credits int NOT NULL DEFAULT 1,
  total_credits_purchased int NOT NULL DEFAULT 1,
  total_credits_used int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_wallets_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.org_credit_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('topup', 'tournament_create', 'tournament_refund', 'admin_grant', 'admin_deduct')),
  credits_delta int NOT NULL,
  amount_inr numeric(10,2) DEFAULT 0.00,
  plan_id text,
  payment_utr text,
  payment_screenshot_url text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'rejected')),
  notes text,
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  performed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_credit_transactions_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.prepaid_plans (
  id text NOT NULL PRIMARY KEY,
  name text NOT NULL,
  price_inr numeric(10,2) NOT NULL,
  tournament_credits int NOT NULL,
  max_teams_per_tournament int NOT NULL DEFAULT 100,
  badge_text text,
  features jsonb DEFAULT '{
    "obs_overlays": false,
    "custom_branding": true,
    "live_streaming": true,
    "ban_system": true
  }'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0
);

-- Seed default plans
INSERT INTO public.prepaid_plans (id, name, price_inr, tournament_credits, max_teams_per_tournament, badge_text, features, sort_order)
VALUES
  ('starter_pack', 'Starter Pass', 999.00, 2, 64, 'Community', '{"obs_overlays": false, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 1),
  ('pro_pack', 'Pro Series Pack', 2199.00, 5, 128, 'Most Popular', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 2),
  ('elite_pack', 'Elite League Pass', 3999.00, 10, 256, 'Best Value', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 3),
  ('custom_pack', 'Custom Enterprise', 0.00, 0, 500, 'Enterprise', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true, "custom_domain": true}'::jsonb, 4)
ON CONFLICT (id) DO NOTHING;

-- Initialize wallets for existing orgs
INSERT INTO public.org_wallets (org_id, tournament_credits, total_credits_purchased)
SELECT id, 1, 1 FROM public.organizations
ON CONFLICT (org_id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.org_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prepaid_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read prepaid plans" ON public.prepaid_plans FOR SELECT USING (true);
CREATE POLICY "Org members can read wallet" ON public.org_wallets FOR SELECT USING (true);
CREATE POLICY "Org members can read transactions" ON public.org_credit_transactions FOR SELECT USING (true);

-- -----------------------------------------------------------------------------
-- Migration [11/16]: 20260822000000_tournament_organising_cost.sql
-- -----------------------------------------------------------------------------
-- Add cost_of_organising field to tournaments table
ALTER TABLE public.tournaments
ADD COLUMN IF NOT EXISTS cost_of_organising numeric(10,2) DEFAULT 0.00;

-- -----------------------------------------------------------------------------
-- Migration [12/16]: 20260922000000_enable_rls_all_tables.sql
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- Migration [13/16]: 20260924000000_multi_stage_qualifier.sql
-- -----------------------------------------------------------------------------
-- Multi-Stage Qualifier System + Tournament Templates
-- Migration: 20260924000000_multi_stage_qualifier.sql

-- =============================================================================
-- 1. ALTER tournaments table: add multi-stage and unlimited registration support
-- =============================================================================

-- Allow unlimited registration (max_teams can be null)
ALTER TABLE public.tournaments ALTER COLUMN max_teams DROP NOT NULL;

-- Add multi-stage and registration type columns
ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS is_multi_stage boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS group_size integer NOT NULL DEFAULT 16,
  ADD COLUMN IF NOT EXISTS registration_type text NOT NULL DEFAULT 'finite'
    CHECK (registration_type IN ('finite', 'unlimited'));

-- =============================================================================
-- 2. Tournament Stages
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.tournament_stages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  stage_order integer NOT NULL,
  stage_name text NOT NULL,
  stage_type text NOT NULL DEFAULT 'qualifier'
    CHECK (stage_type IN ('qualifier', 'semifinal', 'final', 'survival', 'custom')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'group_draw', 'ongoing', 'completed')),
  teams_per_group integer NOT NULL DEFAULT 16,
  qualify_count integer,
  point_system jsonb,
  points_carry_forward boolean NOT NULL DEFAULT false,
  seeding_method text NOT NULL DEFAULT 'random'
    CHECK (seeding_method IN ('random', 'serpentine', 'manual')),
  whatsapp_group_link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tournament_stages_pkey PRIMARY KEY (id),
  CONSTRAINT unique_stage_order UNIQUE (tournament_id, stage_order)
);

CREATE INDEX IF NOT EXISTS idx_tournament_stages_tournament_id
  ON public.tournament_stages(tournament_id);

-- =============================================================================
-- 3. Stage Groups
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.stage_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.tournament_stages(id) ON DELETE CASCADE,
  group_name text NOT NULL,
  group_order integer NOT NULL,
  whatsapp_group_link text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stage_groups_pkey PRIMARY KEY (id),
  CONSTRAINT unique_group_order UNIQUE (stage_id, group_order)
);

CREATE INDEX IF NOT EXISTS idx_stage_groups_stage_id
  ON public.stage_groups(stage_id);

-- =============================================================================
-- 4. Stage Group Teams (junction: teams <-> groups)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.stage_group_teams (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_group_id uuid NOT NULL REFERENCES public.stage_groups(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.tournament_teams(id) ON DELETE CASCADE,
  seed integer,
  is_bye boolean NOT NULL DEFAULT false,
  is_qualified boolean,
  is_wildcard boolean NOT NULL DEFAULT false,
  qualification_rank integer,
  total_points integer NOT NULL DEFAULT 0,
  total_kills integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stage_group_teams_pkey PRIMARY KEY (id),
  CONSTRAINT unique_team_per_group UNIQUE (stage_group_id, team_id)
);

CREATE INDEX IF NOT EXISTS idx_stage_group_teams_group_id
  ON public.stage_group_teams(stage_group_id);

CREATE INDEX IF NOT EXISTS idx_stage_group_teams_team_id
  ON public.stage_group_teams(team_id);

-- =============================================================================
-- 5. Add stage/group context to tournament_matches
-- =============================================================================

ALTER TABLE public.tournament_matches
  ADD COLUMN IF NOT EXISTS stage_id uuid REFERENCES public.tournament_stages(id),
  ADD COLUMN IF NOT EXISTS stage_group_id uuid REFERENCES public.stage_groups(id);

CREATE INDEX IF NOT EXISTS idx_tournament_matches_stage_id
  ON public.tournament_matches(stage_id);

CREATE INDEX IF NOT EXISTS idx_tournament_matches_stage_group_id
  ON public.tournament_matches(stage_group_id);

-- =============================================================================
-- 6. Tournament Templates
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.tournament_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  game text,
  icon text,
  is_builtin boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  org_id uuid,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tournament_templates_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_tournament_templates_org_id
  ON public.tournament_templates(org_id);

-- =============================================================================
-- 7. Enable RLS on new tables
-- =============================================================================

ALTER TABLE public.tournament_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_group_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_templates ENABLE ROW LEVEL SECURITY;

-- Read-only public access for stages, groups, and group teams
CREATE POLICY "Public read access for tournament_stages"
  ON public.tournament_stages FOR SELECT USING (true);
CREATE POLICY "Public read access for stage_groups"
  ON public.stage_groups FOR SELECT USING (true);
CREATE POLICY "Public read access for stage_group_teams"
  ON public.stage_group_teams FOR SELECT USING (true);
CREATE POLICY "Public read access for tournament_templates"
  ON public.tournament_templates FOR SELECT USING (true);

-- Service role can do everything (admin operations use service client)
CREATE POLICY "Service role full access for tournament_stages"
  ON public.tournament_stages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access for stage_groups"
  ON public.stage_groups FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access for stage_group_teams"
  ON public.stage_group_teams FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access for tournament_templates"
  ON public.tournament_templates FOR ALL USING (true) WITH CHECK (true);

-- =============================================================================
-- 8. Seed built-in templates
-- =============================================================================

INSERT INTO public.tournament_templates (name, description, game, icon, is_builtin, config)
VALUES
  (
    'Quick Match (16 Teams)',
    'Standard 16-team single-lobby tournament. Perfect for daily scrims and small community events.',
    NULL,
    '⚡',
    true,
    '{
      "format": "points",
      "registration_type": "finite",
      "max_teams": 16,
      "group_size": 16,
      "is_multi_stage": false,
      "is_multiple_days": false,
      "entry_fee": 30,
      "stages": []
    }'::jsonb
  ),
  (
    'Quick Match (12 Teams)',
    'Standard 12-team lobby for Free Fire. Single round with points format.',
    'Free Fire',
    '🔥',
    true,
    '{
      "format": "points",
      "registration_type": "finite",
      "max_teams": 12,
      "group_size": 12,
      "is_multi_stage": false,
      "is_multiple_days": false,
      "entry_fee": 30,
      "stages": []
    }'::jsonb
  ),
  (
    'Open Qualifier (Small)',
    'Unlimited registration → Qualifier → Finals. Best for 30-50 team community tournaments.',
    NULL,
    '🏅',
    true,
    '{
      "format": "points",
      "registration_type": "unlimited",
      "max_teams": null,
      "group_size": 16,
      "is_multi_stage": true,
      "is_multiple_days": true,
      "entry_fee": 30,
      "stages": [
        { "stage_name": "Qualifier", "stage_type": "qualifier", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "random" },
        { "stage_name": "Grand Finals", "stage_type": "final", "teams_per_group": 16, "qualify_count": null, "seeding_method": "serpentine" }
      ]
    }'::jsonb
  ),
  (
    'Open Qualifier (Medium)',
    'Unlimited registration → Qualifier → Semi-Finals → Finals. Best for 50-150 team tournaments.',
    NULL,
    '🏆',
    true,
    '{
      "format": "points",
      "registration_type": "unlimited",
      "max_teams": null,
      "group_size": 16,
      "is_multi_stage": true,
      "is_multiple_days": true,
      "entry_fee": 50,
      "stages": [
        { "stage_name": "Qualifier Round 1", "stage_type": "qualifier", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "random" },
        { "stage_name": "Semi-Finals", "stage_type": "semifinal", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "serpentine" },
        { "stage_name": "Grand Finals", "stage_type": "final", "teams_per_group": 16, "qualify_count": null, "seeding_method": "serpentine" }
      ]
    }'::jsonb
  ),
  (
    'Open Qualifier (Large)',
    'Unlimited registration → Q1 → Q2 → Semi-Finals → Finals. Ideal for 150+ team major events.',
    NULL,
    '👑',
    true,
    '{
      "format": "points",
      "registration_type": "unlimited",
      "max_teams": null,
      "group_size": 16,
      "is_multi_stage": true,
      "is_multiple_days": true,
      "entry_fee": 50,
      "stages": [
        { "stage_name": "Qualifier Round 1", "stage_type": "qualifier", "teams_per_group": 16, "qualify_count": 8, "seeding_method": "random" },
        { "stage_name": "Qualifier Round 2", "stage_type": "qualifier", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "serpentine" },
        { "stage_name": "Semi-Finals", "stage_type": "semifinal", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "serpentine" },
        { "stage_name": "Grand Finals", "stage_type": "final", "teams_per_group": 16, "qualify_count": null, "seeding_method": "serpentine" }
      ]
    }'::jsonb
  ),
  (
    'League Format',
    '64 teams in 4 groups of 16. Group stage → Playoffs. Round-robin league style.',
    NULL,
    '🏟️',
    true,
    '{
      "format": "points",
      "registration_type": "finite",
      "max_teams": 64,
      "group_size": 16,
      "is_multi_stage": true,
      "is_multiple_days": true,
      "entry_fee": 50,
      "stages": [
        { "stage_name": "Group Stage", "stage_type": "qualifier", "teams_per_group": 16, "qualify_count": 4, "seeding_method": "serpentine" },
        { "stage_name": "Playoffs", "stage_type": "final", "teams_per_group": 16, "qualify_count": null, "seeding_method": "serpentine" }
      ]
    }'::jsonb
  ),
  (
    'Free Entry Scrim',
    'Free-to-enter 16-team practice scrim. No entry fee, quick single-day format.',
    NULL,
    '🎮',
    true,
    '{
      "format": "points",
      "registration_type": "finite",
      "max_teams": 16,
      "group_size": 16,
      "is_multi_stage": false,
      "is_multiple_days": false,
      "entry_fee": 0,
      "stages": []
    }'::jsonb
  )
ON CONFLICT DO NOTHING;

-- -----------------------------------------------------------------------------
-- Migration [14/16]: 20261001000000_qualifier_system_enhancements.sql
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- Migration [15/16]: 20261003000000_cascade_stage_matches.sql
-- -----------------------------------------------------------------------------
-- Migration to add ON DELETE CASCADE on foreign keys pointing to tournament_stages and stage_groups from tournament_matches

-- 1. tournament_matches.stage_id -> tournament_stages(id)
ALTER TABLE public.tournament_matches
  DROP CONSTRAINT IF EXISTS tournament_matches_stage_id_fkey,
  ADD CONSTRAINT tournament_matches_stage_id_fkey
    FOREIGN KEY (stage_id)
    REFERENCES public.tournament_stages(id)
    ON DELETE CASCADE;

-- 2. tournament_matches.stage_group_id -> stage_groups(id)
ALTER TABLE public.tournament_matches
  DROP CONSTRAINT IF EXISTS tournament_matches_stage_group_id_fkey,
  ADD CONSTRAINT tournament_matches_stage_group_id_fkey
    FOREIGN KEY (stage_group_id)
    REFERENCES public.stage_groups(id)
    ON DELETE CASCADE;

-- -----------------------------------------------------------------------------
-- Migration [16/16]: 20261004000000_add_verified_by.sql
-- -----------------------------------------------------------------------------
-- Add verified_by column to tournament_teams for AI / Admin payment verification tracking
-- Migration: 20261004000000_add_verified_by.sql

ALTER TABLE public.tournament_teams 
  ADD COLUMN IF NOT EXISTS verified_by text;

