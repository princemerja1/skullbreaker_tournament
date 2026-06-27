"use server";

import { createServiceClient } from "@/lib/supabase/server";

export async function fetchOverlayData(slug: string, roundName?: string) {
  const supabase = createServiceClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, banner_url, point_system")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    return { error: "Tournament not found" };
  }

  const [
    { data: teams },
    { data: matches }
  ] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("id, team_name, logo_url")
      .eq("tournament_id", tournament.id)
      .eq("payment_status", "verified"),
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, scheduled_time")
      .eq("tournament_id", tournament.id)
      .in("status", ["completed", "active", "pending"])
  ]);

  const teamIds = teams?.map(t => t.id) || [];
  
  const { data: players } = await supabase
    .from("tournament_players")
    .select("id, player_name, tournament_team_id")
    .in("tournament_team_id", teamIds);

  const mappedPlayers = players?.map(p => ({
    id: p.id,
    ign: p.player_name,
    team_id: p.tournament_team_id
  })) || [];

  const matchIds = matches?.map(m => m.id) || [];
  
  let matchResults: any[] = [];
  let playerResults: any[] = [];

  if (matchIds.length > 0) {
    const [
      { data: teamResults },
      { data: individualResults }
    ] = await Promise.all([
      supabase
        .from("match_results")
        .select("match_id, team_id, kills, placement, points")
        .in("match_id", matchIds),
      supabase
        .from("match_player_results")
        .select("match_id, team_id, player_id, kills")
        .in("match_id", matchIds)
    ]);
    
    matchResults = teamResults || [];
    playerResults = individualResults || [];
  }

  return {
    tournament,
    teams: teams || [],
    matches: matches || [],
    players: mappedPlayers,
    matchResults,
    playerResults
  };
}

export async function setOverlayRound(slug: string, round: string) {
  const supabase = createServiceClient();
  
  // Broadcast the change to open OBS overlays
  const channel = supabase.channel('overlay-updates');
  await channel.send({
    type: 'broadcast',
    event: 'change_round',
    payload: { slug, round }
  });

  // Persist the state in the point_system JSONB column
  const { data: t } = await supabase.from("tournaments").select("id, point_system").eq("slug", slug).single();
  if (t) {
    const updatedPointSystem = { ...(t.point_system || {}), overlay_round: round };
    await supabase.from("tournaments").update({ point_system: updatedPointSystem }).eq("id", t.id);
  }
}
