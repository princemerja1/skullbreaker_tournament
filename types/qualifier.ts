import { StageStatus } from "./index";

export interface TeamStanding {
  id: string; // stage_group_teams.id
  team_id: string;
  stage_group_id: string;
  seed: number | null;
  is_bye: boolean;
  is_qualified: boolean | null;
  is_wildcard: boolean;
  qualification_rank: number | null;
  total_points: number;
  total_kills: number;
  wwcd_count: number;
  best_match_score: number;
  matches_played: number;
  is_disqualified?: boolean;
  team_name?: string;
  logo_url?: string | null;
}

export interface TiebreakerFlag {
  rank: number;
  tied_team_ids: string[];
  reason: string;
}

export interface GroupStandings {
  stage_group_id: string;
  group_name: string;
  qualify_count: number | null;
  standings: TeamStanding[];
  cutoff_ties: TiebreakerFlag[];
}

export interface QualificationResult {
  stage_group_id: string;
  qualify_count: number;
  qualified_teams: TeamStanding[];
  eliminated_teams: TeamStanding[];
  standings: TeamStanding[];
  tiebreaker_flags: TiebreakerFlag[];
  has_unresolvable_ties: boolean;
}

export interface CarryForwardData {
  team_id: string;
  total_points: number;
  total_kills: number;
  wwcd_count: number;
}

export interface AdvancementPreview {
  from_stage_id: string;
  from_stage_name: string;
  to_stage_id: string;
  to_stage_name: string;
  teams_to_promote: {
    team_id: string;
    team_name: string;
    origin_group_id: string;
    origin_group_name: string;
    rank: number;
    points: number;
    kills: number;
    wwcd: number;
    carry_forward_applied: boolean;
  }[];
  total_teams: number;
  target_groups_count: number;
  seeding_method: string;
}

export interface AuditLogEntry {
  id?: string;
  actor_id: string;
  actor_email?: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  tournament_id?: string | null;
  previous_state?: any;
  new_state?: any;
  metadata?: Record<string, any>;
  created_at?: string;
}

export interface StageTransitionValidation {
  valid: boolean;
  error?: string;
}

export interface MatchCredential {
  match_id: string;
  round_name: string;
  map_name: string;
  match_day: number;
  scheduled_time: string | null;
  room_id: string | null;
  room_pass: string | null;
  status: "pending" | "active" | "completed";
}

export interface StageJourneyNode {
  stage_id: string;
  stage_name: string;
  stage_order: number;
  stage_type: string;
  stage_status: StageStatus;
  group_id: string | null;
  group_name: string | null;
  seed: number | null;
  qualification_rank: number | null;
  is_qualified: boolean | null;
  total_points: number;
  total_kills: number;
  wwcd_count: number;
  matches_played: number;
  total_matches_in_group: number;
  completed_matches_in_group: number;
  whatsapp_group_link: string | null;
}

export interface QualifierJourney {
  team_id: string;
  tournament_id: string;
  stages: StageJourneyNode[];
  current_stage_index: number;
  overall_status: "awaiting_draw" | "in_progress" | "qualified" | "eliminated" | "champion";
}
