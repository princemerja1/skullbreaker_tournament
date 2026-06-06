-- Add slot_no to teams table
ALTER TABLE teams ADD COLUMN IF NOT EXISTS slot_no INTEGER;
