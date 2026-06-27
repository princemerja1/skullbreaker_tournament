-- 1. Delete Match Results
DELETE FROM match_results 
WHERE id IN (
  '11111111-1111-1111-1111-111111111111', 
  '22222222-2222-2222-2222-222222222222', 
  '33333333-3333-3333-3333-333333333333', 
  '44444444-4444-4444-4444-444444444444'
);

-- 2. Delete Tournament Matches
DELETE FROM tournament_matches 
WHERE id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';

-- 3. Delete Tournament Players
DELETE FROM tournament_players 
WHERE tournament_team_id IN (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 
  'cccccccc-cccc-cccc-cccc-cccccccccccc', 
  'dddddddd-dddd-dddd-dddd-dddddddddddd'
);

-- 4. Delete Tournament Teams
DELETE FROM tournament_teams 
WHERE id IN (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 
  'cccccccc-cccc-cccc-cccc-cccccccccccc', 
  'dddddddd-dddd-dddd-dddd-dddddddddddd'
);

-- 5. Delete Tournament
DELETE FROM tournaments 
WHERE id = '99999999-9999-9999-9999-999999999999';
