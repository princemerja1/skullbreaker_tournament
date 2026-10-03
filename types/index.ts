export type PaymentStatus = "pending" | "verified" | "rejected";
export type TournamentStatus = "upcoming" | "registration" | "ongoing" | "completed";
export type StageStatus = "pending" | "group_draw" | "ongoing" | "completed";
export type StageType = "qualifier" | "semifinal" | "final" | "survival" | "custom";
export type SeedingMethod = "random" | "serpentine" | "manual";
export type RegistrationType = "finite" | "unlimited";

// --- Legacy / Shared Types ---
export interface Settings {
  id: string;
  tournament_name: string;
  entry_fee: number;
  max_teams: number;
  tournament_date: string;
  banner_url: string | null;
  tournament_status: "open" | "closed" | "completed";
  tournament_started: boolean;
  r1_map: string;
  r2_map: string;
  r3_map: string;
  active_round: string;
  r1_room_id: string | null;
  r1_room_pass: string | null;
  r2_room_id: string | null;
  r2_room_pass: string | null;
  r3_room_id: string | null;
  r3_room_pass: string | null;
  whatsapp_group_link: string | null;
  prize_1?: string | null;
  prize_2?: string | null;
  prize_3?: string | null;
  prize_4?: string | null;
  updated_at: string;
}

// --- New Org Schema Types ---
export interface OrgTeam {
  id: string;
  name: string;
  game: string;
  description: string | null;
  cover_image_url: string | null;
  created_at: string;
}

export interface OrgPlayer {
  id: string;
  team_id: string | null;
  ign: string;
  real_name: string | null;
  role: string | null;
  social_links: any;
  photo_url: string | null;
  created_at: string;
}

export interface Sponsor {
  id: string;
  name: string;
  logo_url: string | null;
  website_url: string | null;
  tier: string;
  is_active: boolean;
  created_at: string;
}

export interface Content {
  id: string;
  type: "video" | "blog" | "news";
  title: string;
  slug: string;
  content: string | null;
  thumbnail_url: string | null;
  author: string | null;
  published_at: string | null;
  created_at: string;
}

export interface Career {
  id: string;
  title: string;
  department: string | null;
  location: string | null;
  description: string | null;
  is_open: boolean;
  created_at: string;
}

// --- New Tournament V2 Schema Types ---
export interface Tournament {
  id: string;
  slug: string;
  name: string;
  game: string;
  format: "points" | "knockout";
  registration_prefix: string;
  registration_seq: number;
  status: TournamentStatus;
  entry_fee: number;
  prize_pool: string | null;
  cost_of_organising?: number | null;
  max_teams: number | null;
  start_date: string | null;
  end_date: string | null;
  banner_url: string | null;
  is_multi_stage: boolean;
  group_size: number;
  registration_type: RegistrationType;
  created_at: string;
  updated_at: string;
}

export interface TournamentMatch {
  id: string;
  tournament_id: string;
  round_name: string;
  map_name: string;
  scheduled_time: string | null;
  room_id: string | null;
  room_pass: string | null;
  next_match_id: string | null;
  status: "pending" | "active" | "completed";
  stage_id: string | null;
  stage_group_id: string | null;
  created_at: string;
}

export interface MatchResult {
  id: string;
  match_id: string;
  team_id: string;
  kills: number;
  placement: number;
  points: number;
  penalty_points?: number;
  penalty_reason?: string | null;
  score: number;
  is_winner: boolean;
  created_at: string;
}

export type BanEntityType = "user_id" | "whatsapp" | "player_ign" | "team_name";
export type BanType = "temporary" | "permanent";

export interface BannedEntity {
  id: string;
  entity_type: BanEntityType;
  entity_value: string;
  game: string;
  reason: string;
  evidence_url?: string | null;
  ban_type: BanType;
  expires_at?: string | null;
  banned_by?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// --- Registration Types (V1 to be adapted for V2) ---
export interface Team {
  id: string;
  registration_id: string;
  user_id?: string;
  tournament_id?: string | null;
  team_name: string;
  logo_url: string;
  captain_name: string;
  whatsapp: string;
  payment_status: PaymentStatus;
  transaction_id: string | null;
  payment_screenshot_url: string | null;
  room_slot?: number | null;
  is_disqualified?: boolean;
  disqualification_reason?: string | null;
  disqualified_at?: string | null;
  r1_room_id?: string | null;
  r2_room_id?: string | null;
  r3_room_id?: string | null;

  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  player_name: string;
  is_substitute: boolean;
  is_disqualified?: boolean;
  disqualification_reason?: string | null;
  disqualified_at?: string | null;
  r1_kills?: number;
  r2_kills?: number;
  r3_kills?: number;
}

export interface LeaderboardEntry {
  id: string;
  team_id: string;
  r1_kills: number;
  r1_rank: number;
  r2_kills: number;
  r2_rank: number;
  r3_kills: number;
  r3_rank: number;
  total_kills: number;
  total_placement: number;
  total_points: number;
  rank: number | null;
  team?: Pick<Team, "team_name" | "logo_url" | "registration_id">;
}

export interface RegistrationPayload {
  user_id?: string;
  team_name: string;
  logo_url: string;
  captain_name: string;
  whatsapp: string;
  players: {
    player_name: string;
    is_substitute: boolean;
  }[];
  accepted_rules?: boolean;
}

export interface MatchPlayerResult {
  id: string;
  match_id: string;
  team_id: string;
  player_id: string;
  kills: number;
  created_at?: string;
}

// --- Multi-Stage Qualifier System Types ---

export interface TournamentStage {
  id: string;
  tournament_id: string;
  stage_order: number;
  stage_name: string;
  stage_type: StageType;
  status: StageStatus;
  teams_per_group: number;
  qualify_count: number | null;
  point_system: any | null;
  points_carry_forward: boolean;
  seeding_method: SeedingMethod;
  whatsapp_group_link: string | null;
  created_at: string;
  updated_at: string;
}

export interface StageGroup {
  id: string;
  stage_id: string;
  group_name: string;
  group_order: number;
  whatsapp_group_link: string | null;
  created_at: string;
}

export interface StageGroupTeam {
  id: string;
  stage_group_id: string;
  team_id: string;
  seed: number | null;
  is_bye: boolean;
  is_qualified: boolean | null;
  is_wildcard: boolean;
  qualification_rank: number | null;
  total_points: number;
  total_kills: number;
  wwcd_count?: number;
  best_match_score?: number;
  matches_played?: number;
  created_at: string;
}

// --- Tournament Templates ---

export interface TemplateStageConfig {
  stage_name: string;
  stage_type: StageType;
  teams_per_group: number;
  qualify_count: number | null;
  seeding_method: SeedingMethod;
}

export interface TemplateConfig {
  format: "points" | "knockout";
  registration_type: RegistrationType;
  max_teams: number | null;
  group_size: number;
  is_multi_stage: boolean;
  is_multiple_days: boolean;
  entry_fee: number;
  point_system?: any;
  stages: TemplateStageConfig[];
}

export interface TournamentTemplate {
  id: string;
  name: string;
  description: string | null;
  game: string | null;
  icon: string | null;
  is_builtin: boolean;
  created_by: string | null;
  org_id: string | null;
  config: TemplateConfig;
  created_at: string;
  updated_at: string;
}

