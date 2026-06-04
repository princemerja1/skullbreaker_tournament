-- Run this script in the Supabase SQL Editor to migrate your database for 3 rounds scoring

-- 1. Drop existing trigger and function so we can modify table structure cleanly
DROP TRIGGER IF EXISTS trg_team_leaderboard ON teams;
DROP FUNCTION IF EXISTS create_leaderboard_for_team();

-- 2. Add round columns to leaderboard table and drop old single-round columns
ALTER TABLE leaderboard 
  ADD COLUMN IF NOT EXISTS r1_kills INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS r1_placement INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS r2_kills INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS r2_placement INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS r3_kills INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS r3_placement INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_kills INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_placement INTEGER NOT NULL DEFAULT 0;

-- Copy old data into Round 1 if present
UPDATE leaderboard 
SET r1_kills = kills, 
    r1_placement = placement_points,
    total_kills = kills,
    total_placement = placement_points,
    total_points = kills + placement_points
WHERE kills IS NOT NULL OR placement_points IS NOT NULL;

-- Drop old columns
ALTER TABLE leaderboard 
  DROP COLUMN IF EXISTS kills,
  DROP COLUMN IF EXISTS placement_points;

-- 3. Re-create trigger function to initialize leaderboard with 3 rounds
CREATE OR REPLACE FUNCTION create_leaderboard_for_team()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.payment_status = 'paid' THEN
    INSERT INTO leaderboard (
      team_id, 
      r1_kills, r1_placement, 
      r2_kills, r2_placement, 
      r3_kills, r3_placement, 
      total_kills, total_placement, total_points
    )
    VALUES (NEW.id, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    ON CONFLICT (team_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Re-bind the trigger to teams table
CREATE TRIGGER trg_team_leaderboard
  AFTER INSERT OR UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION create_leaderboard_for_team();
