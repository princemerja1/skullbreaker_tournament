-- Migration: Add penalty_points and penalty_reason to match_results

ALTER TABLE public.match_results
ADD COLUMN IF NOT EXISTS penalty_points integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS penalty_reason text;
