-- Run this in your Supabase SQL Editor to add active_round column to the settings table
ALTER TABLE settings 
  ADD COLUMN IF NOT EXISTS active_round TEXT NOT NULL DEFAULT 'overall';
