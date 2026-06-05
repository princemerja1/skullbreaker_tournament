-- Run this in your Supabase SQL Editor to add tournament_started flag to the settings table
ALTER TABLE settings
  ADD COLUMN IF NOT EXISTS tournament_started BOOLEAN NOT NULL DEFAULT FALSE;
