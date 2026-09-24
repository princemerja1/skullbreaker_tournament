"use server";

import fs from "fs";
import path from "path";
import { createServiceClient } from "@/lib/supabase/server";
import { notifyGoogleIndexingBatch } from "@/lib/googleIndexing";

function getTeamLogoUrl(teamId: string, dbLogoUrl: string | null) {
  try {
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
  } catch (e) {
    // Read-only filesystem error in production serverless environments
  }
  return dbLogoUrl;
}

export async function fetchOverlayData(
  slug: string,
  roundName?: string,
  stageId?: string,
  groupId?: string
) {
  const supabase = createServiceClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, banner_url, point_system, org_id, organizations (id, name, slug, logo_url, primary_color, accent_color)")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    return { error: "Tournament not found" };
  }

  // If groupId is specified, filter eligible teams
  let eligibleTeamIds: string[] | null = null;
  if (groupId) {
    const { data: grpTeams } = await supabase
      .from("stage_group_teams")
      .select("team_id")
      .eq("stage_group_id", groupId);
    if (grpTeams && grpTeams.length > 0) {
      eligibleTeamIds = grpTeams.map((gt) => gt.team_id);
    }
  } else if (stageId) {
    const { data: stgGroups } = await supabase
      .from("stage_groups")
      .select("id")
      .eq("stage_id", stageId);
    if (stgGroups && stgGroups.length > 0) {
      const gIds = stgGroups.map((g) => g.id);
      const { data: stgTeams } = await supabase
        .from("stage_group_teams")
        .select("team_id")
        .in("stage_group_id", gIds);
      if (stgTeams && stgTeams.length > 0) {
        eligibleTeamIds = Array.from(new Set(stgTeams.map((t) => t.team_id)));
      }
    }
  }

  let teamsQuery = supabase
    .from("tournament_teams")
    .select("id, team_name, logo_url")
    .eq("tournament_id", tournament.id)
    .eq("payment_status", "verified");

  if (eligibleTeamIds && eligibleTeamIds.length > 0) {
    teamsQuery = teamsQuery.in("id", eligibleTeamIds);
  }

  let matchesQuery = supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, status, scheduled_time, match_day, stage_id, stage_group_id")
    .eq("tournament_id", tournament.id)
    .in("status", ["completed", "active", "pending"]);

  if (groupId) {
    matchesQuery = matchesQuery.eq("stage_group_id", groupId);
  } else if (stageId) {
    matchesQuery = matchesQuery.eq("stage_id", stageId);
  }

  const [
    { data: teams },
    { data: matches }
  ] = await Promise.all([
    teamsQuery,
    matchesQuery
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
  
  // 1. Persist the state in the point_system JSONB column first
  const { data: t } = await supabase.from("tournaments").select("id, point_system").eq("slug", slug).single();
  if (t) {
    const updatedPointSystem = { ...(t.point_system || {}), overlay_round: round };
    await supabase.from("tournaments").update({ point_system: updatedPointSystem }).eq("id", t.id);
  }

  // 2. Broadcast the change to open OBS overlays by subscribing properly
  const channelName = `overlay-round-${Date.now()}`;
  const channel = supabase.channel(channelName);
  
  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      supabase.removeChannel(channel);
      resolve();
    }, 4000);

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        try {
          await channel.send({
            type: 'broadcast',
            event: 'change_round',
            payload: { slug, round }
          });
        } catch (err) {
          console.error("Failed to send change_round broadcast:", err);
        } finally {
          clearTimeout(timeout);
          setTimeout(() => {
            supabase.removeChannel(channel);
            resolve();
          }, 500);
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timeout);
        supabase.removeChannel(channel);
        resolve();
      }
    });
  });

  return { success: true, round };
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

  // Safely attempt local filesystem directory creation for local development
  let localDirPath: string | null = null;
  try {
    const dirPath = path.join(process.cwd(), "public", "logos", "teams");
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    localDirPath = dirPath;
  } catch (fsErr) {
    console.warn("[downloadTournamentLogos] Local filesystem is read-only or unavailable:", fsErr);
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
      
      const contentType = response.headers.get("content-type") || "image/png";
      let ext = "png";
      if (contentType.includes("jpeg") || contentType.includes("jpg")) ext = "jpg";
      else if (contentType.includes("svg")) ext = "svg";
      else if (contentType.includes("webp")) ext = "webp";
      else if (contentType.includes("gif")) ext = "gif";
      else {
        const urlParts = team.logo_url.split('.');
        const lastPart = urlParts[urlParts.length - 1]?.split('?')[0]?.split('#')[0];
        if (lastPart && lastPart.length <= 4) {
          ext = lastPart.toLowerCase();
        }
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // 1. Upload to Supabase Storage bucket `team-logos` under `cached-logos/${team.id}.${ext}`
      const storagePath = `cached-logos/${team.id}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("team-logos")
        .upload(storagePath, new Uint8Array(buffer), {
          contentType,
          upsert: true,
        });

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage.from("team-logos").getPublicUrl(storagePath);
        if (publicUrlData?.publicUrl) {
          // Update team's logo_url in database to permanent Supabase Storage URL
          await supabase.from("tournament_teams").update({ logo_url: publicUrlData.publicUrl }).eq("id", team.id);
        }
      } else {
        console.warn(`[downloadTournamentLogos] Supabase storage upload notice for ${team.id}:`, uploadError.message);
      }

      // 2. Safely write to local disk if filesystem is available (local dev)
      if (localDirPath) {
        try {
          const filePath = path.join(localDirPath, `${team.id}.${ext}`);
          const extensions = ["png", "jpg", "jpeg", "webp", "svg", "gif"];
          for (const e of extensions) {
            const oldPath = path.join(localDirPath, `${team.id}.${e}`);
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          }
          await fs.promises.writeFile(filePath, buffer);
        } catch (localWriteErr) {
          // Ignore local write error on read-only environments
        }
      }
      
      results.push({ teamId: team.id, status: "success" });
    } catch (err: any) {
      results.push({ teamId: team.id, status: "failed", reason: err.message });
    }
  }

  // Force sync OBS overlays since logos changed!
  const { data: tournament } = await supabase.from("tournaments").select("slug").eq("id", tournamentId).single();
  if (tournament) {
    const channelName = `overlay-sync-${Date.now()}`;
    const channel = supabase.channel(channelName);
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        supabase.removeChannel(channel);
        resolve();
      }, 3000);

      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.send({
            type: 'broadcast',
            event: 'update_data',
            payload: { slug: tournament.slug }
          });
          clearTimeout(timeout);
          setTimeout(() => {
            supabase.removeChannel(channel);
            resolve();
          }, 500);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          clearTimeout(timeout);
          supabase.removeChannel(channel);
          resolve();
        }
      });
    });
  }

  return { success: true, results };
}
