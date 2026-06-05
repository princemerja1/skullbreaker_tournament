-- SQL Script to insert 16 test teams with players and trigger leaderboard entries
-- Run this in your Supabase SQL Editor

-- 1. Clear existing team/player data to avoid name conflict
TRUNCATE TABLE teams CASCADE;

-- 2. Insert 16 teams and their players
DO $$
DECLARE
  t1 UUID; t2 UUID; t3 UUID; t4 UUID; t5 UUID; t6 UUID; t7 UUID; t8 UUID;
  t9 UUID; t10 UUID; t11 UUID; t12 UUID; t13 UUID; t14 UUID; t15 UUID; t16 UUID;
BEGIN
  -- Insert Teams and capture their IDs
  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-001', 'Team Soul', 'Mortal', '9876543210', 'paid', 'https://placehold.co/100') RETURNING id INTO t1;
  
  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-002', 'GodLike Esports', 'JONATHAN', '9876543211', 'paid', 'https://placehold.co/100') RETURNING id INTO t2;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-003', 'Global Esports', 'Mavi', '9876543212', 'paid', 'https://placehold.co/100') RETURNING id INTO t3;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-004', 'Team XSpark', 'Scout', '9876543213', 'paid', 'https://placehold.co/100') RETURNING id INTO t4;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-005', 'Orangutan Esports', 'Ash', '9876543214', 'paid', 'https://placehold.co/100') RETURNING id INTO t5;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-006', 'Revenant Esports', 'Sensei', '9876543215', 'paid', 'https://placehold.co/100') RETURNING id INTO t6;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-007', 'Hydra Esports', 'Dynamo', '9876543216', 'paid', 'https://placehold.co/100') RETURNING id INTO t7;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-008', 'Gods Reign', 'Destro', '9876543217', 'paid', 'https://placehold.co/100') RETURNING id INTO t8;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-009', 'Entity Gaming', 'Saumraj', '9876543218', 'paid', 'https://placehold.co/100') RETURNING id INTO t9;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-010', 'Team 8Bit', 'Goldy', '9876543219', 'paid', 'https://placehold.co/100') RETURNING id INTO t10;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-011', 'Blind Esports', 'Spower', '9876543220', 'paid', 'https://placehold.co/100') RETURNING id INTO t11;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-012', 'Enigma Gaming', 'Owais', '9876543221', 'paid', 'https://placehold.co/100') RETURNING id INTO t12;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-013', 'Reckoning Esports', 'Punk', '9876543222', 'paid', 'https://placehold.co/100') RETURNING id INTO t13;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-014', 'Medusa Gaming', 'Viper', '9876543223', 'paid', 'https://placehold.co/100') RETURNING id INTO t14;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-015', 'Maniac Esports', 'Regaltos', '9876543224', 'paid', 'https://placehold.co/100') RETURNING id INTO t15;

  INSERT INTO teams (registration_id, team_name, captain_name, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-016', 'Skull Breakers', 'Alpha', '9876543225', 'paid', 'https://placehold.co/100') RETURNING id INTO t16;

  -- Insert Players for Team 1
  INSERT INTO players (team_id, player_name) VALUES 
  (t1, 'Mortal'), (t1, 'Viper'), (t1, 'Regaltos'), (t1, 'Sangwan');

  -- Insert Players for Team 2
  INSERT INTO players (team_id, player_name) VALUES 
  (t2, 'JONATHAN'), (t2, 'Neyoo'), (t2, 'Zgod'), (t2, 'ClutchGod');

  -- Insert Players for Team 3
  INSERT INTO players (team_id, player_name) VALUES 
  (t3, 'Mavi'), (t3, 'Joker'), (t3, 'Ninja'), (t3, 'Ra1n');

  -- Insert Players for Team 4
  INSERT INTO players (team_id, player_name) VALUES 
  (t4, 'Scout'), (t4, 'Mavi'), (t4, 'Ultron'), (t4, 'GiLL');

  -- Insert Players for Team 5
  INSERT INTO players (team_id, player_name) VALUES 
  (t5, 'Ash'), (t5, 'Drigger'), (t5, 'WizzUP'), (t5, 'Believe');

  -- Insert Players for Team 6
  INSERT INTO players (team_id, player_name) VALUES 
  (t6, 'Sensei'), (t6, 'MJ'), (t6, 'Fierce'), (t6, 'Aquanox');

  -- Insert Players for Team 7
  INSERT INTO players (team_id, player_name) VALUES 
  (t7, 'Dynamo'), (t7, 'Kronten'), (t7, 'Alpha'), (t7, 'Shreeman');

  -- Insert Players for Team 8
  INSERT INTO players (team_id, player_name) VALUES 
  (t8, 'Destro'), (t8, 'Justin'), (t8, 'Wonda'), (t8, 'Hero');

  -- Insert Players for Team 9
  INSERT INTO players (team_id, player_name) VALUES 
  (t9, 'Saumraj'), (t9, 'Trojen'), (t9, 'Secret'), (t9, 'Gamlaboy');

  -- Insert Players for Team 10
  INSERT INTO players (team_id, player_name) VALUES 
  (t10, 'Goldy'), (t10, '8bitRex'), (t10, 'Juicy'), (t10, 'Mighty');

  -- Insert Players for Team 11
  INSERT INTO players (team_id, player_name) VALUES 
  (t11, 'Spower'), (t11, 'Rony'), (t11, 'Sarkar'), (t11, 'Nakul');

  -- Insert Players for Team 12
  INSERT INTO players (team_id, player_name) VALUES 
  (t12, 'Owais'), (t12, 'Maxtern'), (t12, 'EnigmaP'), (t12, 'EnigmaK');

  -- Insert Players for Team 13
  INSERT INTO players (team_id, player_name) VALUES 
  (t13, 'Punk'), (t13, 'Reckoner1'), (t13, 'Reckoner2'), (t13, 'Reckoner3');

  -- Insert Players for Team 14
  INSERT INTO players (team_id, player_name) VALUES 
  (t14, 'Viper'), (t14, 'Medusa1'), (t14, 'Medusa2'), (t14, 'Medusa3');

  -- Insert Players for Team 15
  INSERT INTO players (team_id, player_name) VALUES 
  (t15, 'Regaltos'), (t15, 'Maniac1'), (t15, 'Maniac2'), (t15, 'Maniac3');

  -- Insert Players for Team 16
  INSERT INTO players (team_id, player_name) VALUES 
  (t16, 'Alpha'), (t16, 'Beta'), (t16, 'Gamma'), (t16, 'Delta');

END $$;
