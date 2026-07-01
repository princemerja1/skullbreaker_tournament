-- ============================================================
-- Seed: "The Grind" - Completed Tournament with Match Data
-- Placement points: 1st=10, 2nd=6, 3rd=5, 4th=4, 5th=3, 6th=2, 7th=1, 8th=1
-- Kill points: 1 per kill
-- ============================================================

BEGIN;

-- ==========================================
-- 1. CREATE TOURNAMENT
-- ==========================================
INSERT INTO tournaments (id, slug, name, game, format, registration_prefix, registration_seq, status, entry_fee, prize_pool, max_teams, start_date, end_date, point_system)
VALUES (
  'a0000000-a000-4000-a000-000000000001',
  'the-grind',
  'The Grind',
  'BGMI',
  'points',
  'GRIND',
  10,
  'completed',
  0,
  '₹500',
  16,
  NOW() - INTERVAL '7 days',
  NOW() - INTERVAL '1 day',
  '{"kill_points": 1, "placement": {"1": 10, "2": 6, "3": 5, "4": 4, "5": 3, "6": 2, "7": 1, "8": 1}}'::jsonb
);

-- ==========================================
-- 2. CREATE TEAMS (10 teams)
-- ==========================================
INSERT INTO tournament_teams (id, tournament_id, registration_id, team_name, logo_url, captain_name, whatsapp, payment_status, room_slot) VALUES
  ('b0000000-b000-4000-b000-000000000001', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0001', 'Ghost Rider',     '', 'Ghost Rider Captain',     '+910000000001', 'verified', 1),
  ('b0000000-b000-4000-b000-000000000002', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0002', 'Alpha Reign',     '', 'Alpha Reign Captain',     '+910000000002', 'verified', 2),
  ('b0000000-b000-4000-b000-000000000003', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0003', 'Team Thakar',     '', 'Team Thakar Captain',     '+910000000003', 'verified', 3),
  ('b0000000-b000-4000-b000-000000000004', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0004', 'Toxic Strikers',  '', 'Toxic Strikers Captain',  '+910000000004', 'verified', 4),
  ('b0000000-b000-4000-b000-000000000005', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0005', 'Team Gala',       '', 'Team Gala Captain',       '+910000000005', 'verified', 5),
  ('b0000000-b000-4000-b000-000000000006', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0006', 'Team Soul',       '', 'Team Soul Captain',       '+910000000006', 'verified', 6),
  ('b0000000-b000-4000-b000-000000000007', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0007', 'Gujarat King',    '', 'Gujarat King Captain',    '+910000000007', 'verified', 7),
  ('b0000000-b000-4000-b000-000000000008', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0008', 'Team ProX',       '', 'Team ProX Captain',       '+910000000008', 'verified', 8),
  ('b0000000-b000-4000-b000-000000000009', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0009', 'LastPixels',      '', 'LastPixels Captain',      '+910000000009', 'verified', 9),
  ('b0000000-b000-4000-b000-000000000010', 'a0000000-a000-4000-a000-000000000001', 'GRIND-0010', '7Teen',           '', '7Teen Captain',           '+910000000010', 'verified', 10);

-- Link 7Teen to user_id
UPDATE tournament_teams
SET user_id = 'c94e02ef-5ee0-4b0a-a224-61d8f1ee0677'
WHERE id = 'b0000000-b000-4000-b000-000000000010';

-- ==========================================
-- 3. CREATE MATCHES (3 rounds)
-- ==========================================
INSERT INTO tournament_matches (id, tournament_id, round_name, map_name, status) VALUES
  ('c0000000-c000-4000-c000-000000000001', 'a0000000-a000-4000-a000-000000000001', 'Round 1', 'Erangel',  'completed'),
  ('c0000000-c000-4000-c000-000000000002', 'a0000000-a000-4000-a000-000000000001', 'Round 2', 'Rondo',    'completed'),
  ('c0000000-c000-4000-c000-000000000003', 'a0000000-a000-4000-a000-000000000001', 'Round 3', 'Miramar',  'completed');

-- ==========================================
-- 4. INSERT MATCH RESULTS
--    points = placement_pts + (kills * 1)
--    Placement: 1st=10, 2nd=6, 3rd=5, 4th=4, 5th=3, 6th=2, 7th=1, 8th=1, 9+=0
-- ==========================================

-- ---- ROUND 1 ----
INSERT INTO match_results (match_id, team_id, placement, kills, points) VALUES
  -- Ghost Rider:     pos=1 (10) + 16 kills = 26
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000001', 1, 16, 26),
  -- Team Thakar:     pos=2 (6)  + 3 kills  = 9
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000003', 2, 3,  9),
  -- Alpha Reign:     pos=3 (5)  + 5 kills  = 10
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000002', 3, 5,  10),
  -- Team Gala:       pos=4 (4)  + 0 kills  = 4
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000005', 4, 0,  4),
  -- Toxic Strikers:  pos=5 (3)  + 4 kills  = 7
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000004', 5, 4,  7),
  -- Team Soul:       pos=6 (2)  + 0 kills  = 2
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000006', 6, 0,  2),
  -- Gujarat King:    pos=7 (1)  + 0 kills  = 1
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000007', 7, 0,  1),
  -- Team ProX:       pos=8 (1)  + 0 kills  = 1
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000008', 8, 0,  1),
  -- 7Teen:           pos=9 (0)  + 0 kills  = 0
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000010', 9, 0,  0),
  -- LastPixels:      pos=10 (0) + 0 kills  = 0
  ('c0000000-c000-4000-c000-000000000001', 'b0000000-b000-4000-b000-000000000009', 10, 0, 0);

-- ---- ROUND 2 ----
INSERT INTO match_results (match_id, team_id, placement, kills, points) VALUES
  -- LastPixels:      pos=1 (10) + 17 kills = 27
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000009', 1, 17, 27),
  -- Team Gala:       pos=2 (6)  + 6 kills  = 12
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000005', 2, 6,  12),
  -- 7Teen:           pos=3 (5)  + 8 kills  = 13
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000010', 3, 8,  13),
  -- Ghost Rider:     pos=4 (4)  + 14 kills = 18
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000001', 4, 14, 18),
  -- Alpha Reign:     pos=5 (3)  + 5 kills  = 8
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000002', 5, 5,  8),
  -- Team Thakar:     pos=6 (2)  + 3 kills  = 5
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000003', 6, 3,  5),
  -- Toxic Strikers:  pos=7 (1)  + 2 kills  = 3
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000004', 7, 2,  3),
  -- Team Soul:       pos=8 (1)  + 1 kill   = 2
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000006', 8, 1,  2),
  -- Team ProX:       pos=9 (0)  + 0 kills  = 0
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000008', 9, 0,  0),
  -- Gujarat King:    pos=10 (0) + 0 kills  = 0
  ('c0000000-c000-4000-c000-000000000002', 'b0000000-b000-4000-b000-000000000007', 10, 0, 0);

-- ---- ROUND 3 ----
-- Note: Team ProX did not play Round 3, so no result row for them
-- Note: Toxic Strikers pos=0 means eliminated early / no placement
INSERT INTO match_results (match_id, team_id, placement, kills, points) VALUES
  -- LastPixels:      pos=1 (10) + 15 kills = 25
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000009', 1, 15, 25),
  -- 7Teen:           pos=2 (6)  + 3 kills  = 9
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000010', 2, 3,  9),
  -- Alpha Reign:     pos=3 (5)  + 0 kills  = 5
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000002', 3, 0,  5),
  -- Gujarat King:    pos=4 (4)  + 0 kills  = 4
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000007', 4, 0,  4),
  -- Ghost Rider:     pos=5 (3)  + 3 kills  = 6
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000001', 5, 3,  6),
  -- Team Gala:       pos=6 (2)  + 0 kills  = 2
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000005', 6, 0,  2),
  -- Team Soul:       pos=7 (1)  + 5 kills  = 6
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000006', 7, 5,  6),
  -- Team Thakar:     pos=8 (1)  + 2 kills  = 3
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000003', 8, 2,  3),
  -- Toxic Strikers:  pos=0 (0)  + 0 kills  = 0 (eliminated / no placement)
  ('c0000000-c000-4000-c000-000000000003', 'b0000000-b000-4000-b000-000000000004', 0, 0,  0);

COMMIT;

-- ==========================================
-- EXPECTED OVERALL LEADERBOARD
-- ==========================================
-- #1  LastPixels      52 pts  (32 kills) | R1: 0  | R2: 27 | R3: 25
-- #2  Ghost Rider     50 pts  (33 kills) | R1: 26 | R2: 18 | R3: 6
-- #3  Alpha Reign     23 pts  (10 kills) | R1: 10 | R2: 8  | R3: 5
-- #4  7Teen           22 pts  (11 kills) | R1: 0  | R2: 13 | R3: 9
-- #5  Team Gala       18 pts  (6 kills)  | R1: 4  | R2: 12 | R3: 2
-- #6  Team Thakar     17 pts  (8 kills)  | R1: 9  | R2: 5  | R3: 3
-- #7  Toxic Strikers  10 pts  (6 kills)  | R1: 7  | R2: 3  | R3: 0
-- #7  Team Soul       10 pts  (6 kills)  | R1: 2  | R2: 2  | R3: 6
-- #9  Gujarat King     5 pts  (0 kills)  | R1: 1  | R2: 0  | R3: 4
-- #10 Team ProX        1 pt   (0 kills)  | R1: 1  | R2: 0  | R3: -
