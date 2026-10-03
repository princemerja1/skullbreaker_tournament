-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.admin_roles (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role = ANY (ARRAY['superadmin'::text, 'tournament_admin'::text, 'content_manager'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT admin_roles_pkey PRIMARY KEY (id),
  CONSTRAINT admin_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.org_teams (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  game text NOT NULL,
  description text,
  cover_image_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT org_teams_pkey PRIMARY KEY (id)
);
CREATE TABLE public.org_players (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  team_id uuid,
  ign text NOT NULL,
  real_name text,
  role text,
  social_links jsonb DEFAULT '{}'::jsonb,
  photo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT org_players_pkey PRIMARY KEY (id),
  CONSTRAINT org_players_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.org_teams(id)
);
CREATE TABLE public.sponsors (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  logo_url text,
  website_url text,
  tier text DEFAULT 'partner'::text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT sponsors_pkey PRIMARY KEY (id)
);
CREATE TABLE public.content (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  type text NOT NULL CHECK (type = ANY (ARRAY['video'::text, 'blog'::text, 'news'::text])),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  content text,
  thumbnail_url text,
  author text,
  published_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT content_pkey PRIMARY KEY (id)
);
CREATE TABLE public.careers (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  department text,
  location text,
  description text,
  is_open boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT careers_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tournaments (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  game text NOT NULL DEFAULT 'bgmi'::text,
  format text NOT NULL DEFAULT 'points'::text CHECK (format = ANY (ARRAY['points'::text, 'knockout'::text])),
  registration_prefix text NOT NULL DEFAULT 'TRN'::text,
  registration_seq integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'upcoming'::text CHECK (status = ANY (ARRAY['upcoming'::text, 'registration'::text, 'ongoing'::text, 'completed'::text])),
  entry_fee integer NOT NULL DEFAULT 0,
  prize_pool text,
  max_teams integer,
  start_date timestamp with time zone,
  end_date timestamp with time zone,
  banner_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  description text,
  point_system jsonb DEFAULT '{"placement": {"1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4, "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1}, "kill_points": 1}'::jsonb,
  prize_distribution jsonb DEFAULT '{}'::jsonb,
  whatsapp_group_link text,
  is_multiple_days boolean NOT NULL DEFAULT false,
  auto_verify boolean NOT NULL DEFAULT true,
  is_multi_stage boolean NOT NULL DEFAULT false,
  group_size integer NOT NULL DEFAULT 16,
  registration_type text NOT NULL DEFAULT 'finite'::text CHECK (registration_type IN ('finite', 'unlimited')),
  CONSTRAINT tournaments_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tournament_teams (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid NOT NULL,
  registration_id text NOT NULL UNIQUE,
  user_id uuid,
  team_name text NOT NULL,
  logo_url text NOT NULL,
  captain_name text NOT NULL,
  whatsapp text NOT NULL,
  payment_status text NOT NULL DEFAULT 'pending'::text CHECK (payment_status = ANY (ARRAY['pending'::text, 'verified'::text, 'rejected'::text])),
  transaction_id text UNIQUE,
  payment_screenshot_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  room_slot integer,
  is_disqualified boolean NOT NULL DEFAULT false,
  disqualification_reason text,
  disqualified_at timestamp with time zone,
  CONSTRAINT tournament_teams_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_teams_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id)
);
CREATE TABLE public.tournament_players (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_team_id uuid NOT NULL,
  player_name text NOT NULL,
  is_substitute boolean NOT NULL DEFAULT false,
  is_disqualified boolean NOT NULL DEFAULT false,
  disqualification_reason text,
  disqualified_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tournament_players_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_players_tournament_team_id_fkey FOREIGN KEY (tournament_team_id) REFERENCES public.tournament_teams(id)
);
CREATE TABLE public.tournament_matches (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid NOT NULL,
  round_name text NOT NULL,
  map_name text NOT NULL,
  scheduled_time timestamp with time zone,
  room_id text,
  room_pass text,
  next_match_id uuid,
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'active'::text, 'completed'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  match_day integer NOT NULL DEFAULT 1,
  stage_id uuid,
  stage_group_id uuid,
  CONSTRAINT tournament_matches_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_matches_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id),
  CONSTRAINT tournament_matches_next_match_id_fkey FOREIGN KEY (next_match_id) REFERENCES public.tournament_matches(id),
  CONSTRAINT tournament_matches_stage_id_fkey FOREIGN KEY (stage_id) REFERENCES public.tournament_stages(id),
  CONSTRAINT tournament_matches_stage_group_id_fkey FOREIGN KEY (stage_group_id) REFERENCES public.stage_groups(id)
);
CREATE TABLE public.match_results (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  match_id uuid NOT NULL,
  team_id uuid NOT NULL,
  kills integer NOT NULL DEFAULT 0,
  placement integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 0,
  score integer NOT NULL DEFAULT 0,
  penalty_points integer NOT NULL DEFAULT 0,
  penalty_reason text,
  is_winner boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT match_results_pkey PRIMARY KEY (id),
  CONSTRAINT match_results_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.tournament_matches(id),
  CONSTRAINT match_results_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.tournament_teams(id)
);
CREATE TABLE public.pending_registrations (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  tournament_id uuid,
  transaction_id text UNIQUE,
  team_name text NOT NULL,
  payload jsonb NOT NULL,
  logo_url text NOT NULL,
  payment_screenshot_url text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '00:30:00'::interval),
  CONSTRAINT pending_registrations_pkey PRIMARY KEY (id),
  CONSTRAINT pending_registrations_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id)
);
CREATE TABLE public.contact_messages (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread'::text CHECK (status = ANY (ARRAY['unread'::text, 'read'::text, 'resolved'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT contact_messages_pkey PRIMARY KEY (id)
);
CREATE TABLE public.match_player_results (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  match_id uuid,
  team_id uuid,
  player_id uuid,
  kills integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT match_player_results_pkey PRIMARY KEY (id),
  CONSTRAINT match_player_results_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.tournament_matches(id),
  CONSTRAINT match_player_results_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.tournament_teams(id),
  CONSTRAINT match_player_results_player_id_fkey FOREIGN KEY (player_id) REFERENCES public.tournament_players(id)
);
CREATE TABLE public.tournament_stages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  stage_order integer NOT NULL,
  stage_name text NOT NULL,
  stage_type text NOT NULL DEFAULT 'qualifier' CHECK (stage_type IN ('qualifier', 'semifinal', 'final', 'survival', 'custom')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'group_draw', 'ongoing', 'completed')),
  teams_per_group integer NOT NULL DEFAULT 16,
  qualify_count integer,
  point_system jsonb,
  points_carry_forward boolean NOT NULL DEFAULT false,
  seeding_method text NOT NULL DEFAULT 'random' CHECK (seeding_method IN ('random', 'serpentine', 'manual')),
  whatsapp_group_link text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tournament_stages_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_stages_tournament_id_fkey FOREIGN KEY (tournament_id) REFERENCES public.tournaments(id) ON DELETE CASCADE,
  CONSTRAINT unique_stage_order UNIQUE (tournament_id, stage_order)
);
CREATE TABLE public.stage_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL,
  group_name text NOT NULL,
  group_order integer NOT NULL,
  whatsapp_group_link text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT stage_groups_pkey PRIMARY KEY (id),
  CONSTRAINT stage_groups_stage_id_fkey FOREIGN KEY (stage_id) REFERENCES public.tournament_stages(id) ON DELETE CASCADE,
  CONSTRAINT unique_group_order UNIQUE (stage_id, group_order)
);
CREATE TABLE public.stage_group_teams (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_group_id uuid NOT NULL,
  team_id uuid NOT NULL,
  seed integer,
  is_bye boolean NOT NULL DEFAULT false,
  is_qualified boolean,
  is_wildcard boolean NOT NULL DEFAULT false,
  qualification_rank integer,
  total_points integer NOT NULL DEFAULT 0,
  total_kills integer NOT NULL DEFAULT 0,
  wwcd_count integer NOT NULL DEFAULT 0,
  best_match_score integer NOT NULL DEFAULT 0,
  matches_played integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT stage_group_teams_pkey PRIMARY KEY (id),
  CONSTRAINT stage_group_teams_stage_group_id_fkey FOREIGN KEY (stage_group_id) REFERENCES public.stage_groups(id) ON DELETE CASCADE,
  CONSTRAINT stage_group_teams_team_id_fkey FOREIGN KEY (team_id) REFERENCES public.tournament_teams(id) ON DELETE CASCADE,
  CONSTRAINT unique_team_per_group UNIQUE (stage_group_id, team_id)
);
CREATE TABLE public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  previous_state jsonb,
  new_state jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.qualification_snapshots (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.tournament_stages(id) ON DELETE CASCADE,
  stage_group_id uuid NOT NULL REFERENCES public.stage_groups(id) ON DELETE CASCADE,
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  qualify_count integer NOT NULL,
  snapshot_data jsonb NOT NULL,
  tiebreaker_flags jsonb DEFAULT '[]'::jsonb,
  determined_by uuid,
  determination_method text NOT NULL DEFAULT 'auto',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT qualification_snapshots_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tournament_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  game text,
  icon text,
  is_builtin boolean NOT NULL DEFAULT false,
  created_by uuid,
  org_id uuid,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT tournament_templates_pkey PRIMARY KEY (id),
  CONSTRAINT tournament_templates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);