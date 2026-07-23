-- Add verified_by column to tournament_teams table if it does not exist
ALTER TABLE public.tournament_teams ADD COLUMN IF NOT EXISTS verified_by TEXT;
