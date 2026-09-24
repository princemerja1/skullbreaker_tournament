import { createServiceClient } from "@/lib/supabase/server";
import type { LeaderboardEntry, Settings, Team } from "@/types";

export async function getSettings(): Promise<Settings> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return {
      id: "default",
      tournament_name: "BGMI Squad Tournament",
      entry_fee: 30,
      max_teams: 16,
      tournament_date: new Date("2026-06-14T15:42:00+05:30").toISOString(),
      banner_url: null,
      tournament_status: "open",
      tournament_started: false,
      r1_map: "Erangel",
      r2_map: "Miramar",
      r3_map: "Sanhok",
      r1_room_id: null,
      r1_room_pass: null,
      r2_room_id: null,
      r2_room_pass: null,
      r3_room_id: null,
      r3_room_pass: null,
      whatsapp_group_link: null,
      active_round: "overall",
      updated_at: new Date().toISOString(),
    };
  }
  return {
    tournament_started: false,
    ...data,
  } as Settings;
}

export async function getConfirmedTeamCount(): Promise<number> {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("teams")
    .select("*", { count: "exact", head: true })
    .eq("payment_status", "paid");

  if (error) return 0;
  return count ?? 0;
}

export async function getPublicTeams(): Promise<Pick<Team, "id" | "team_name" | "logo_url">[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("teams")
    .select("id, team_name, logo_url")
    .eq("payment_status", "paid")
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return data;
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leaderboard")
    .select(`
      id,
      team_id,
      r1_kills,
      r1_rank,
      r2_kills,
      r2_rank,
      r3_kills,
      r3_rank,
      total_kills,
      total_placement,
      total_points,
      rank,
      teams ( team_name, logo_url, registration_id )
    `)
    .order("total_points", { ascending: false })
    .order("total_placement", { ascending: false })
    .order("total_kills", { ascending: false });

  if (error || !data) return [];

  return data.map((row: any) => {
    const teams = row.teams as { team_name: string; logo_url: string; registration_id: string } | { team_name: string; logo_url: string; registration_id: string }[] | null;
    const team = Array.isArray(teams) ? teams[0] : teams;
    return {
      id: row.id,
      team_id: row.team_id,
      r1_kills: row.r1_kills,
      r1_rank: row.r1_rank,
      r2_kills: row.r2_kills,
      r2_rank: row.r2_rank,
      r3_kills: row.r3_kills,
      r3_rank: row.r3_rank,
      total_kills: row.total_kills,
      total_placement: row.total_placement,
      total_points: row.total_points,
      rank: row.rank,
      team: team
        ? { team_name: team.team_name, logo_url: team.logo_url, registration_id: team.registration_id }
        : undefined,
    };
  });
}

export async function isTeamNameTaken(teamName: string): Promise<boolean> {
  const supabase = createServiceClient();
  const normalized = teamName.trim().toLowerCase();
  const now = new Date().toISOString();

  const [teamsResult, pendingResult] = await Promise.all([
    supabase
      .from("teams")
      .select("team_name")
      .ilike("team_name", teamName.trim()),
    supabase
      .from("pending_registrations")
      .select("team_name")
      .filter("expires_at", "gt", now)
      .ilike("team_name", teamName.trim())
  ]);

  if (teamsResult.data && teamsResult.data.length > 0) return true;

  if (!pendingResult.data) return false;
  return pendingResult.data.length > 0;
}

export async function hasAvailableSlots(): Promise<boolean> {
  const [settings, count] = await Promise.all([
    getSettings(),
    getConfirmedTeamCount()
  ]);
  if (settings.max_teams === null || settings.max_teams <= 0) return settings.tournament_status === "open";
  return count < settings.max_teams && settings.tournament_status === "open";
}

export async function getUserProfileTeam(userId: string) {
  const supabase = createServiceClient();
  const { data: team, error } = await supabase
    .from("teams")
    .select(`*, players(*)`)
    .eq("user_id", userId)
    .maybeSingle();
    
  if (error || !team) return null;
  return team;
}

export async function getTopFraggers() {
  const supabase = createServiceClient();
  const { data: players, error } = await supabase
    .from("players")
    .select(`
      id,
      player_name,
      r1_kills,
      r2_kills,
      r3_kills,
      teams ( team_name, logo_url )
    `);

  if (error || !players) return [];

  const playersWithTotal = players.map((p: any) => {
    const total_kills = (p.r1_kills || 0) + (p.r2_kills || 0) + (p.r3_kills || 0);
    const team = Array.isArray(p.teams) ? p.teams[0] : p.teams;
    return {
      id: p.id,
      player_name: p.player_name,
      total_kills,
      team_name: team?.team_name,
      team_logo: team?.logo_url
    };
  });

  const maxKills = Math.max(...playersWithTotal.map(p => p.total_kills));
  if (maxKills === 0) return [];

  return playersWithTotal.filter(p => p.total_kills === maxKills);
}

export async function getAllPlayersStats() {
  const supabase = createServiceClient();
  const { data: players, error } = await supabase
    .from("players")
    .select(`
      id,
      player_name,
      r1_kills,
      r2_kills,
      r3_kills,
      teams ( team_name, logo_url )
    `);

  if (error || !players) return [];

  return players.map((p: any) => {
    const team = Array.isArray(p.teams) ? p.teams[0] : p.teams;
    return {
      id: p.id,
      player_name: p.player_name,
      r1_kills: p.r1_kills || 0,
      r2_kills: p.r2_kills || 0,
      r3_kills: p.r3_kills || 0,
      total_kills: (p.r1_kills || 0) + (p.r2_kills || 0) + (p.r3_kills || 0),
      team_name: team?.team_name || "Unknown",
      team_logo: team?.logo_url || ""
    };
  });
}
