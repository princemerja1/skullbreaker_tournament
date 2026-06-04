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
  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-001', 'Team Soul', 'Mortal', '5123456789', '9876543210', 'paid', 'https://placehold.co/100') RETURNING id INTO t1;
  
  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-002', 'GodLike Esports', 'JONATHAN', '5223456789', '9876543211', 'paid', 'https://placehold.co/100') RETURNING id INTO t2;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-003', 'Global Esports', 'Mavi', '5323456789', '9876543212', 'paid', 'https://placehold.co/100') RETURNING id INTO t3;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-004', 'Team XSpark', 'Scout', '5423456789', '9876543213', 'paid', 'https://placehold.co/100') RETURNING id INTO t4;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-005', 'Orangutan Esports', 'Ash', '5523456789', '9876543214', 'paid', 'https://placehold.co/100') RETURNING id INTO t5;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-006', 'Revenant Esports', 'Sensei', '5623456789', '9876543215', 'paid', 'https://placehold.co/100') RETURNING id INTO t6;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-007', 'Hydra Esports', 'Dynamo', '5723456789', '9876543216', 'paid', 'https://placehold.co/100') RETURNING id INTO t7;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-008', 'Gods Reign', 'Destro', '5823456789', '9876543217', 'paid', 'https://placehold.co/100') RETURNING id INTO t8;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-009', 'Entity Gaming', 'Saumraj', '5923456789', '9876543218', 'paid', 'https://placehold.co/100') RETURNING id INTO t9;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-010', 'Team 8Bit', 'Goldy', '5023456789', '9876543219', 'paid', 'https://placehold.co/100') RETURNING id INTO t10;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-011', 'Blind Esports', 'Spower', '5113456789', '9876543220', 'paid', 'https://placehold.co/100') RETURNING id INTO t11;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-012', 'Enigma Gaming', 'Owais', '5223456780', '9876543221', 'paid', 'https://placehold.co/100') RETURNING id INTO t12;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-013', 'Reckoning Esports', 'Punk', '5333456789', '9876543222', 'paid', 'https://placehold.co/100') RETURNING id INTO t13;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-014', 'Medusa Gaming', 'Viper', '5443456789', '9876543223', 'paid', 'https://placehold.co/100') RETURNING id INTO t14;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-015', 'Maniac Esports', 'Regaltos', '5553456789', '9876543224', 'paid', 'https://placehold.co/100') RETURNING id INTO t15;

  INSERT INTO teams (registration_id, team_name, captain_name, captain_bgmi_id, whatsapp, payment_status, logo_url)
  VALUES ('CTX-BGMI-016', 'Skull Breakers', 'Alpha', '5663456789', '9876543225', 'paid', 'https://placehold.co/100') RETURNING id INTO t16;

  -- Insert Players for Team 1
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t1, 'Mortal', '5123456789'), (t1, 'Viper', '5123456790'), (t1, 'Regaltos', '5123456791'), (t1, 'Sangwan', '5123456792');

  -- Insert Players for Team 2
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t2, 'JONATHAN', '5223456789'), (t2, 'Neyoo', '5223456790'), (t2, 'Zgod', '5223456791'), (t2, 'ClutchGod', '5223456792');

  -- Insert Players for Team 3
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t3, 'Mavi', '5323456789'), (t3, 'Joker', '5323456790'), (t3, 'Ninja', '5323456791'), (t3, 'Ra1n', '5323456792');

  -- Insert Players for Team 4
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t4, 'Scout', '5423456789'), (t4, 'Mavi', '5423456790'), (t4, 'Ultron', '5423456791'), (t4, 'GiLL', '5423456792');

  -- Insert Players for Team 5
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t5, 'Ash', '5523456789'), (t5, 'Drigger', '5523456790'), (t5, 'WizzUP', '5523456791'), (t5, 'Believe', '5523456792');

  -- Insert Players for Team 6
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t6, 'Sensei', '5623456789'), (t6, 'MJ', '5623456790'), (t6, 'Fierce', '5623456791'), (t6, 'Aquanox', '5623456792');

  -- Insert Players for Team 7
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t7, 'Dynamo', '5723456789'), (t7, 'Kronten', '5723456790'), (t7, 'Alpha', '5723456791'), (t7, 'Shreeman', '5723456792');

  -- Insert Players for Team 8
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t8, 'Destro', '5823456789'), (t8, 'Justin', '5823456790'), (t8, 'Wonda', '5823456791'), (t8, 'Hero', '5823456792');

  -- Insert Players for Team 9
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t9, 'Saumraj', '5923456789'), (t9, 'Trojen', '5923456790'), (t9, 'Secret', '5923456791'), (t9, 'Gamlaboy', '5923456792');

  -- Insert Players for Team 10
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t10, 'Goldy', '5023456789'), (t10, '8bitRex', '5023456790'), (t10, 'Juicy', '5023456791'), (t10, 'Mighty', '5023456792');

  -- Insert Players for Team 11
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t11, 'Spower', '5113456789'), (t11, 'Rony', '5113456790'), (t11, 'Sarkar', '5113456791'), (t11, 'Nakul', '5113456792');

  -- Insert Players for Team 12
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t12, 'Owais', '5223456780'), (t12, 'Maxtern', '5223456781'), (t12, 'EnigmaP', '5223456782'), (t12, 'EnigmaK', '5223456783');

  -- Insert Players for Team 13
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t13, 'Punk', '5333456789'), (t13, 'Reckoner1', '5333456790'), (t13, 'Reckoner2', '5333456791'), (t13, 'Reckoner3', '5333456792');

  -- Insert Players for Team 14
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t14, 'Viper', '5443456789'), (t14, 'Medusa1', '5443456790'), (t14, 'Medusa2', '5443456791'), (t14, 'Medusa3', '5443456792');

  -- Insert Players for Team 15
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t15, 'Regaltos', '5553456789'), (t15, 'Maniac1', '5553456790'), (t15, 'Maniac2', '5553456791'), (t15, 'Maniac3', '5553456792');

  -- Insert Players for Team 16
  INSERT INTO players (team_id, player_name, bgmi_id) VALUES 
  (t16, 'Alpha', '5663456789'), (t16, 'Beta', '5663456790'), (t16, 'Gamma', '5663456791'), (t16, 'Delta', '5663456792');

END $$;
