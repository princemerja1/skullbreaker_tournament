-- Migration: Add payment_screenshot_url to teams table
ALTER TABLE teams ADD COLUMN IF NOT EXISTS payment_screenshot_url TEXT;
