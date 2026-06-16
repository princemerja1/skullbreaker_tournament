-- Add room_slot to tournament_teams
ALTER TABLE public.tournament_teams ADD COLUMN IF NOT EXISTS room_slot INTEGER;
