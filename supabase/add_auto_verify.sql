-- Add auto_verify column to tournaments table
ALTER TABLE public.tournaments 
ADD COLUMN IF NOT EXISTS auto_verify BOOLEAN NOT NULL DEFAULT true;
