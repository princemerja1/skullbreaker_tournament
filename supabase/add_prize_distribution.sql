-- Add prize_distribution column to tournaments table
ALTER TABLE public.tournaments
ADD COLUMN IF NOT EXISTS prize_distribution JSONB DEFAULT '{}'::jsonb;
