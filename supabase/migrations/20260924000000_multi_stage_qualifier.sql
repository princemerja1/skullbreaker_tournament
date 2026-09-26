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
