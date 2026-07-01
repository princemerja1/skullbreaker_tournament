-- ==========================================
-- SKULLBREAKER ESPORTS V2
-- Multi-day Tournament Support Migration
-- Run this in your Supabase SQL Editor
-- ==========================================

-- 1. Add is_multiple_days to tournaments table
ALTER TABLE tournaments 
ADD COLUMN IF NOT EXISTS is_multiple_days BOOLEAN DEFAULT false NOT NULL;

-- 2. Add match_day to tournament_matches table
ALTER TABLE tournament_matches 
ADD COLUMN IF NOT EXISTS match_day INTEGER DEFAULT 1 NOT NULL;
