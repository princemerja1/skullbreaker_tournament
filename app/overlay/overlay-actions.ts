"use server";

import fs from "fs";
import path from "path";
import { createServiceClient } from "@/lib/supabase/server";
import { notifyGoogleIndexingBatch } from "@/lib/googleIndexing";

function getTeamLogoUrl(teamId: string, dbLogoUrl: string | null) {
  const dirPath = path.join(process.cwd(), "public", "logos", "teams");
  const extensions = ["png", "jpg", "jpeg", "webp", "svg", "gif"];
  
  if (fs.existsSync(dirPath)) {
    for (const ext of extensions) {
      const localPath = path.join(dirPath, `${teamId}.${ext}`);
      if (fs.existsSync(localPath)) {
        return `/logos/teams/${teamId}.${ext}`;
      }
    }
  }
  return dbLogoUrl;
}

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
      .select("id, round_name, map_name, status, scheduled_time, match_day")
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

  const mappedTeams = teams?.map(t => ({
    ...t,
    logo_url: getTeamLogoUrl(t.id, t.logo_url)
  })) || [];

  return {
    tournament,
    teams: mappedTeams,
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

export async function updateTournamentPointSystem(slug: string, pointSystem: any) {
  const supabase = createServiceClient();
  const { data: t } = await supabase.from("tournaments").select("id, point_system").eq("slug", slug).single();
  if (t) {
    const currentPointSystem = (t.point_system as any) || {};
    const updatedPointSystem = {
      ...currentPointSystem,
      ...pointSystem,
      alive_players: {
        ...(currentPointSystem.alive_players || {}),
        ...(pointSystem.alive_players || {})
      }
    };

    await supabase.from("tournaments").update({ point_system: updatedPointSystem }).eq("id", t.id);

    // Google Indexing submission for updated point system (fire-and-forget)
    if (slug) {
      const urls = [
        `https://www.skullbreaker.in/tournaments/${slug}`,
        `https://www.skullbreaker.in/tournaments/${slug}/matches`,
        `https://www.skullbreaker.in/tournaments/${slug}/leaderboard`,
        `https://www.skullbreaker.in/tournaments/${slug}/register`
      ];
      notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
        console.error("[Google Indexing] Failed to submit tournament URLs in updateTournamentPointSystem:", err);
      });
    }
  }
}

export async function downloadTournamentLogos(tournamentId: string) {
  const supabase = createServiceClient();
  
  // Fetch all verified teams for this tournament
  const { data: teams, error } = await supabase
    .from("tournament_teams")
    .select("id, team_name, logo_url")
    .eq("tournament_id", tournamentId)
    .eq("payment_status", "verified");

  if (error || !teams) {
    return { error: error?.message || "No teams found" };
  }

  const dirPath = path.join(process.cwd(), "public", "logos", "teams");
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  const results = [];
  for (const team of teams) {
    if (!team.logo_url) continue;
    try {
      const response = await fetch(team.logo_url);
      if (!response.ok) {
        results.push({ teamId: team.id, status: "failed", reason: `HTTP error ${response.status}` });
        continue;
      }
      
      const contentType = response.headers.get("content-type") || "";
      let ext = "png"; // default
      if (contentType.includes("jpeg") || contentType.includes("jpg")) ext = "jpg";
      else if (contentType.includes("svg")) ext = "svg";
      else if (contentType.includes("webp")) ext = "webp";
      else if (contentType.includes("gif")) ext = "gif";
      else {
        // try to get from url extension
        const urlParts = team.logo_url.split('.');
        const lastPart = urlParts[urlParts.length - 1]?.split('?')[0]?.split('#')[0];
        if (lastPart && lastPart.length <= 4) {
          ext = lastPart.toLowerCase();
        }
      }

      const fileName = `${team.id}.${ext}`;
      const filePath = path.join(dirPath, fileName);
      
      // Remove any existing logo files for this team with other extensions first
      const extensions = ["png", "jpg", "jpeg", "webp", "svg", "gif"];
      for (const e of extensions) {
        const oldPath = path.join(dirPath, `${team.id}.${e}`);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      await fs.promises.writeFile(filePath, buffer);
      
      results.push({ teamId: team.id, status: "success" });
    } catch (err: any) {
      results.push({ teamId: team.id, status: "failed", reason: err.message });
    }
  }

  // Force sync OBS overlays since logos changed!
  const { data: tournament } = await supabase.from("tournaments").select("slug").eq("id", tournamentId).single();
  if (tournament) {
    const channel = supabase.channel('overlay-updates');
    await channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: tournament.slug }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });
  }

  return { success: true, results };
}
