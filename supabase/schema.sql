-- BGMI Tournament Registration Schema
-- Run in Supabase SQL Editor

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tournament settings (single row enforced by app)
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_name TEXT NOT NULL DEFAULT 'BGMI Squad Tournament',
  entry_fee INTEGER NOT NULL DEFAULT 30,
  max_teams INTEGER NOT NULL DEFAULT 16,
  tournament_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  banner_url TEXT,
  tournament_status TEXT NOT NULL DEFAULT 'open' CHECK (tournament_status IN ('open', 'closed', 'completed')),
  tournament_started BOOLEAN NOT NULL DEFAULT FALSE,
  r1_room_id TEXT,
  r2_room_id TEXT,
  r3_room_id TEXT,
  r1_map TEXT NOT NULL DEFAULT 'Erangel',
  r2_map TEXT NOT NULL DEFAULT 'Miramar',
  r3_map TEXT NOT NULL DEFAULT 'Sanhok',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO settings (tournament_name, entry_fee, max_teams, tournament_date, r1_map, r2_map, r3_map)
VALUES ('BGMI Squad Tournament', 30, 16, NOW() + INTERVAL '7 days', 'Erangel', 'Miramar', 'Sanhok');

-- Teams (confirmed registrations only have payment_status = 'paid')
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id TEXT UNIQUE NOT NULL,
  user_id UUID,
  team_name TEXT UNIQUE NOT NULL,
  logo_url TEXT NOT NULL,
  captain_name TEXT NOT NULL,
  captain_bgmi_id TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  payment_id TEXT,
  razorpay_order_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teams_payment_status ON teams(payment_status);
CREATE INDEX idx_teams_user_id ON teams(user_id);
CREATE INDEX idx_teams_team_name ON teams(team_name);

-- Players
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  player_name TEXT NOT NULL,
  bgmi_id TEXT NOT NULL,
  is_substitute BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_players_team_id ON players(team_id);

-- Leaderboard
CREATE TABLE leaderboard (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID UNIQUE NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  r1_kills INTEGER NOT NULL DEFAULT 0,
  r1_rank INTEGER NOT NULL DEFAULT 0,
  r2_kills INTEGER NOT NULL DEFAULT 0,
  r2_rank INTEGER NOT NULL DEFAULT 0,
  r3_kills INTEGER NOT NULL DEFAULT 0,
  r3_rank INTEGER NOT NULL DEFAULT 0,
  total_kills INTEGER NOT NULL DEFAULT 0,
  total_placement INTEGER NOT NULL DEFAULT 0,
  total_points INTEGER NOT NULL DEFAULT 0,
  rank INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Pending registrations (before payment confirmed)
CREATE TABLE pending_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  razorpay_order_id TEXT UNIQUE NOT NULL,
  team_name TEXT NOT NULL,
  payload JSONB NOT NULL,
  logo_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes')
);

CREATE INDEX idx_pending_order ON pending_registrations(razorpay_order_id);
CREATE INDEX idx_pending_team_name ON pending_registrations(team_name);

-- Registration ID sequence helper
CREATE SEQUENCE registration_id_seq START 1;

-- Function to generate registration ID
CREATE OR REPLACE FUNCTION generate_registration_id()
RETURNS TEXT AS $$
DECLARE
  next_num INTEGER;
BEGIN
  next_num := nextval('registration_id_seq');
  RETURN 'CTX-BGMI-' || LPAD(next_num::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

-- Auto-create leaderboard row when team is confirmed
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

CREATE TRIGGER trg_team_leaderboard
  AFTER INSERT OR UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION create_leaderboard_for_team();

-- Ranks are recalculated in admin server actions after score updates

-- Storage bucket (run separately or via dashboard):
-- Create bucket: team-logos (public read)

-- RLS policies (service role used server-side; enable for anon read on public data)
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read settings" ON settings FOR SELECT USING (true);
CREATE POLICY "Public read paid teams" ON teams FOR SELECT USING (payment_status = 'paid');
CREATE POLICY "Public read leaderboard" ON leaderboard FOR SELECT USING (true);

-- No public write policies; all writes via service role on server
