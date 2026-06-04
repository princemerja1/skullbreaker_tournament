-- SQL Script to migrate to the 16-Team Match Point System
-- Run this in your Supabase SQL Editor

-- 1. Drop trigger and function
DROP TRIGGER IF EXISTS trg_team_leaderboard ON teams;
DROP FUNCTION IF EXISTS create_leaderboard_for_team();

-- 2. Rename columns
ALTER TABLE leaderboard RENAME COLUMN r1_placement TO r1_rank;
ALTER TABLE leaderboard RENAME COLUMN r2_placement TO r2_rank;
ALTER TABLE leaderboard RENAME COLUMN r3_placement TO r3_rank;

-- 3. Recreate trigger function
CREATE OR REPLACE FUNCTION create_leaderboard_for_team()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.payment_status = 'paid' THEN
    INSERT INTO leaderboard (
      team_id,
      r1_kills, r1_rank,
      r2_kills, r2_rank,
      r3_kills, r3_rank,
      total_kills, total_placement, total_points
    )
    VALUES (NEW.id, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    ON CONFLICT (team_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Re-bind the trigger
CREATE TRIGGER trg_team_leaderboard
  AFTER INSERT OR UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION create_leaderboard_for_team();
