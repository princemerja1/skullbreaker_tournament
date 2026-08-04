-- Migration: Add free slot claim details to tournament_teams

ALTER TABLE public.tournament_teams
ADD COLUMN IF NOT EXISTS has_free_slot boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS free_slot_discount numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS net_fee numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS free_slot_source_tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL;
