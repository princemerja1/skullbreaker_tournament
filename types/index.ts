export type PaymentStatus = "pending" | "paid" | "failed";
export type TournamentStatus = "open" | "closed" | "completed";

export interface Settings {
  id: string;
  tournament_name: string;
  entry_fee: number;
  max_teams: number;
  tournament_date: string;
  banner_url: string | null;
  tournament_status: TournamentStatus;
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

export interface Team {
  id: string;
  registration_id: string;
  user_id?: string;
  team_name: string;
  logo_url: string;
  captain_name: string;
  whatsapp: string;
  payment_status: PaymentStatus;
  payment_id: string | null;
  razorpay_order_id: string | null;
  r1_room_id?: string | null;
  r2_room_id?: string | null;
  r3_room_id?: string | null;
  payment_screenshot_url?: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  player_name: string;
  is_substitute: boolean;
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

export interface PendingRegistration {
  id: string;
  razorpay_order_id: string;
  team_name: string;
  payload: RegistrationPayload;
  logo_url: string;
  created_at: string;
}
