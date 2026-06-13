-- Migration: Re-sequence all existing paid teams in order of registration to remove gaps in IDs and slots
-- Run this in your Supabase SQL Editor

-- 1. Update existing paid teams to temporary IDs to avoid UNIQUE constraint collisions during update
WITH reordered_teams AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC) as row_num
  FROM teams
  WHERE payment_status = 'paid'
)
UPDATE teams t
SET registration_id = 'TEMP-BGMI-' || LPAD(r.row_num::TEXT, 3, '0')
FROM reordered_teams r
WHERE t.id = r.id;

-- 2. Convert the temporary IDs back to the final sequential CTX-BGMI format
UPDATE teams
SET registration_id = REPLACE(registration_id, 'TEMP-BGMI-', 'CTX-BGMI-')
WHERE registration_id LIKE 'TEMP-BGMI-%';

-- 3. Reset the registration_id_seq sequence helper to match the next new team number
SELECT setval('registration_id_seq', COALESCE((SELECT COUNT(*) FROM teams WHERE payment_status = 'paid'), 0) + 1, false);
