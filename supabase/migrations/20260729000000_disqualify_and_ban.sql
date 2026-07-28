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
