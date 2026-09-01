-- Add cost_of_organising field to tournaments table
ALTER TABLE public.tournaments
ADD COLUMN IF NOT EXISTS cost_of_organising numeric(10,2) DEFAULT 0.00;
