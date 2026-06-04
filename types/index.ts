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
  updated_at: string;
}

export interface Team {
  id: string;
  registration_id: string;
  team_name: string;
  logo_url: string;
  captain_name: string;
  captain_bgmi_id: string;
  whatsapp: string;
  payment_status: PaymentStatus;
  payment_id: string | null;
  razorpay_order_id: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  team_id: string;
  player_name: string;
  bgmi_id: string;
  is_substitute: boolean;
}

export interface LeaderboardEntry {
  id: string;
  team_id: string;
  r1_kills: number;
  r1_placement: number;
  r2_kills: number;
  r2_placement: number;
  r3_kills: number;
  r3_placement: number;
  total_kills: number;
  total_placement: number;
  total_points: number;
  rank: number | null;
  team?: Pick<Team, "team_name" | "logo_url">;
}

export interface RegistrationPayload {
  team_name: string;
  logo_url: string;
  captain_name: string;
  captain_bgmi_id: string;
  whatsapp: string;
  players: {
    player_name: string;
    bgmi_id: string;
    is_substitute: boolean;
  }[];
}

export interface PendingRegistration {
  id: string;
  razorpay_order_id: string;
  team_name: string;
  payload: RegistrationPayload;
  logo_url: string;
  created_at: string;
}
