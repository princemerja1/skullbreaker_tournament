-- Run this in your Supabase SQL Editor to add per-match room IDs to tournament settings
ALTER TABLE settings
  ADD COLUMN IF NOT EXISTS r1_room_id TEXT,
  ADD COLUMN IF NOT EXISTS r2_room_id TEXT,
  ADD COLUMN IF NOT EXISTS r3_room_id TEXT;
