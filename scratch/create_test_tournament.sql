-- 1. Create a test completed tournament with the requested prize distribution
INSERT INTO tournaments (
  id,
  name,
  slug,
  game,
  status,
  max_teams,
  entry_fee,
  prize_pool,
  prize_distribution,
  description,
  start_date
) VALUES (
  '99999999-9999-9999-9999-999999999999',
  'Test Completed Cup',
  'test-completed-cup',
  'BGMI',
  'completed',
  16,
  10,
  170,
  '{"1": {"amount": 100, "free_slot": false}, "2": {"amount": 50, "free_slot": false}, "3": {"amount": 20, "free_slot": false}, "4": {"amount": 0, "free_slot": true}}'::jsonb,
  'Test completed tournament to check the free slot claiming workflow.',
  NOW()
) ON CONFLICT (id) DO NOTHING;

-- 2. Insert 4 verified teams
-- Team 1 (Rank 1)
INSERT INTO tournament_teams (
  id, tournament_id, registration_id, team_name, captain_name, whatsapp, payment_status, logo_url
) VALUES (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '99999999-9999-9999-9999-999999999999',
  'TEST-0001',
  'Alpha Squad',
  'Alpha Leader',
  '919876543210',
  'verified',
  ''
) ON CONFLICT (id) DO NOTHING;

-- Team 2 (Rank 2)
INSERT INTO tournament_teams (
  id, tournament_id, registration_id, team_name, captain_name, whatsapp, payment_status, logo_url
) VALUES (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '99999999-9999-9999-9999-999999999999',
  'TEST-0002',
  'Beta Force',
  'Beta Leader',
  '919876543211',
  'verified',
  ''
) ON CONFLICT (id) DO NOTHING;

-- Team 3 (Rank 3)
INSERT INTO tournament_teams (
  id, tournament_id, registration_id, team_name, captain_name, whatsapp, payment_status, logo_url
) VALUES (
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  '99999999-9999-9999-9999-999999999999',
  'TEST-0003',
  'Gamma Team',
  'Gamma Leader',
  '919876543212',
  'verified',
  ''
) ON CONFLICT (id) DO NOTHING;

-- Team 4 (Rank 4 - Assigned to user's User ID)
INSERT INTO tournament_teams (
  id, tournament_id, registration_id, team_name, captain_name, whatsapp, payment_status, logo_url, user_id
) VALUES (
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  '99999999-9999-9999-9999-999999999999',
  'TEST-0004',
  'Roster Claimers',
  'IGL Leader',
  '919876543213',
  'verified',
  '',
  '714f646e-5331-4799-be23-804d44595103'
) ON CONFLICT (id) DO NOTHING;


-- 3. Insert Players for each team
-- Players for Team 1
INSERT INTO tournament_players (id, tournament_team_id, player_name, is_substitute) VALUES
('a1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AlphaOne', false),
('a2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AlphaTwo', false),
('a3333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AlphaThree', false),
('a4444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'AlphaFour', false)
ON CONFLICT (id) DO NOTHING;

-- Players for Team 2
INSERT INTO tournament_players (id, tournament_team_id, player_name, is_substitute) VALUES
('b1111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'BetaOne', false),
('b2222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'BetaTwo', false),
('b3333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'BetaThree', false),
('b4444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'BetaFour', false)
ON CONFLICT (id) DO NOTHING;

-- Players for Team 3
INSERT INTO tournament_players (id, tournament_team_id, player_name, is_substitute) VALUES
('c1111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'GammaOne', false),
('c2222222-2222-2222-2222-222222222222', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'GammaTwo', false),
('c3333333-3333-3333-3333-333333333333', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'GammaThree', false),
('c4444444-4444-4444-4444-444444444444', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'GammaFour', false)
ON CONFLICT (id) DO NOTHING;

-- Players for Team 4 (User's Team)
INSERT INTO tournament_players (id, tournament_team_id, player_name, is_substitute) VALUES
('d1111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'WinnerOne', false),
('d2222222-2222-2222-2222-222222222222', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'WinnerTwo', false),
('d3333333-3333-3333-3333-333333333333', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'WinnerThree', false),
('d4444444-4444-4444-4444-444444444444', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'WinnerFour', false)
ON CONFLICT (id) DO NOTHING;


-- 4. Create a completed match
INSERT INTO tournament_matches (
  id, tournament_id, round_name, map_name, status, scheduled_time
) VALUES (
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  '99999999-9999-9999-9999-999999999999',
  'Round 1',
  'Erangel',
  'completed',
  NOW()
) ON CONFLICT (id) DO NOTHING;


-- 5. Insert Match Results to set points & kills
-- Alpha Squad: 1st Place (15 Pts, 10 Kills)
INSERT INTO match_results (id, match_id, team_id, kills, points) VALUES (
  '11111111-1111-1111-1111-111111111111', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 10, 15
) ON CONFLICT (id) DO NOTHING;

-- Beta Force: 2nd Place (12 Pts, 8 Kills)
INSERT INTO match_results (id, match_id, team_id, kills, points) VALUES (
  '22222222-2222-2222-2222-222222222222', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 8, 12
) ON CONFLICT (id) DO NOTHING;

-- Gamma Team: 3rd Place (10 Pts, 5 Kills)
INSERT INTO match_results (id, match_id, team_id, kills, points) VALUES (
  '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 5, 10
) ON CONFLICT (id) DO NOTHING;

-- Roster Claimers (User's Team): 4th Place (8 Pts, 4 Kills) -> Gets the free slot
INSERT INTO match_results (id, match_id, team_id, kills, points) VALUES (
  '44444444-4444-4444-4444-444444444444', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 4, 8
) ON CONFLICT (id) DO NOTHING;
