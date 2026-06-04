-- Run this in your Supabase SQL Editor to add map columns to the settings table
ALTER TABLE settings 
  ADD COLUMN IF NOT EXISTS r1_map TEXT NOT NULL DEFAULT 'Erangel',
  ADD COLUMN IF NOT EXISTS r2_map TEXT NOT NULL DEFAULT 'Miramar',
  ADD COLUMN IF NOT EXISTS r3_map TEXT NOT NULL DEFAULT 'Sanhok';
