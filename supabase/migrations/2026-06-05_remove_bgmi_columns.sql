-- Migration: remove BGMI ID columns
-- Drops legacy captain_bgmi_id and players.bgmi_id columns.

BEGIN;

ALTER TABLE IF EXISTS players DROP COLUMN IF EXISTS bgmi_id;
ALTER TABLE IF EXISTS teams DROP COLUMN IF EXISTS captain_bgmi_id;

COMMIT;
