-- Add verified_by column to tournament_teams for AI / Admin payment verification tracking
-- Migration: 20261004000000_add_verified_by.sql

ALTER TABLE public.tournament_teams 
  ADD COLUMN IF NOT EXISTS verified_by text;

