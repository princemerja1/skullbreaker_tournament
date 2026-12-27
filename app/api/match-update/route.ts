import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";
import { revalidatePath } from "next/cache";
import { calculateMatchPoints } from "@/lib/utils";
import { sendRealtimeBroadcast } from "@/lib/realtime-broadcast";
import crypto from "crypto";

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const apiKey = process.env.OCR_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Server authentication misconfigured" }, { status: 500 });
    }

    // 1. Authenticate Request using HMAC-SHA256 or Bearer token
    const signature = request.headers.get("x-signature") || request.headers.get("x-webhook-signature");
    const authHeader = request.headers.get("authorization") || request.headers.get("x-api-key");
    
    let isAuthorized = false;

    if (signature) {
      const cleanSig = signature.replace(/^sha256=/, "").trim();
      const expectedSig = crypto
        .createHmac("sha256", apiKey)
        .update(rawBody)
        .digest("hex");

      try {
        const cleanBuf = Buffer.from(cleanSig, "utf-8");
        const expBuf = Buffer.from(expectedSig, "utf-8");
        if (cleanBuf.length === expBuf.length && crypto.timingSafeEqual(cleanBuf, expBuf)) {
          isAuthorized = true;
        }
      } catch (e) {
        isAuthorized = false;
      }
    }

    if (!isAuthorized && authHeader) {
      const providedKey = authHeader.startsWith("Bearer ") ? authHeader.substring(7).trim() : authHeader.trim();
      const provBuf = Buffer.from(providedKey, "utf-8");
      const apiBuf = Buffer.from(apiKey, "utf-8");
      if (provBuf.length === apiBuf.length && crypto.timingSafeEqual(provBuf, apiBuf)) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized: Invalid HMAC signature or API key" }, { status: 401 });
    }

    // 2. Parse Match ID from query params
    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("match_id");
    
    if (!matchId) {
      return NextResponse.json({ error: "Missing match_id parameter" }, { status: 400 });
    }

    let body: any = {};
    try {
      body = JSON.parse(rawBody);
    } catch (parseErr) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const screenType = body.screen_type;

    if (!screenType) {
      return NextResponse.json({ error: "Missing screen_type in payload" }, { status: 400 });
    }

    // 3. Initialize Supabase
    const supabase = createServiceClient();

    // 4. Retrieve Match and Tournament info
    const { data: match, error: matchError } = await supabase
      .from("tournament_matches")
      .select("id, tournament_id, tournaments(id, slug, point_system)")
      .eq("id", matchId)
      .single();

    if (matchError || !match) {
      console.error("Match not found or error:", matchError);
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const tournament = match.tournaments as any;
    if (!tournament) {
      return NextResponse.json({ error: "Associated tournament not found" }, { status: 404 });
    }

    // 5. Fetch verified non-disqualified teams and their active players
    const { data: teams, error: teamsError } = await supabase
      .from("tournament_teams")
      .select("id, team_name, room_slot, is_disqualified")
      .eq("tournament_id", match.tournament_id)
      .eq("payment_status", "verified");

    if (teamsError || !teams) {
      console.error("Failed to fetch tournament teams:", teamsError);
      return NextResponse.json({ error: "Database error fetching teams" }, { status: 500 });
    }

    const activeTeams = teams.filter((t) => !t.is_disqualified);
    const teamIds = activeTeams.map(t => t.id);
    if (teamIds.length === 0) {
      return NextResponse.json({ status: "success", message: "No registered/verified teams in this tournament" });
    }

    const { data: rawPlayers, error: playersError } = await supabase
      .from("tournament_players")
      .select("id, player_name, tournament_team_id, is_disqualified")
      .in("tournament_team_id", teamIds);

    if (playersError || !rawPlayers) {
      console.error("Failed to fetch tournament players:", playersError);
      return NextResponse.json({ error: "Database error fetching players" }, { status: 500 });
    }
    const players = rawPlayers.filter((p) => !p.is_disqualified);

    // 6. Extract players and kills from OCR payload
    const ocrPlayers: { name: string; kills: number; alive?: boolean }[] = [];

    if (screenType === "in_game_overlay") {
      for (const slotKey in body.slots || {}) {
        const slot = body.slots[slotKey];
        for (const p of slot.players || []) {
          if (p.name) {
            ocrPlayers.push({
              name: p.name,
              kills: p.eliminations || 0,
              alive: p.alive
            });
          }
        }
      }
    } else if (screenType === "match_results") {
      for (const rankKey in body.ranks || {}) {
        const rank = body.ranks[rankKey];
        for (const p of rank.players || []) {
          if (p.name) {
            ocrPlayers.push({
              name: p.name,
              kills: p.finishes || 0
            });
          }
        }
      }
    } else {
      return NextResponse.json({ error: "Unsupported screen_type" }, { status: 400 });
    }

    if (ocrPlayers.length === 0) {
      return NextResponse.json({ status: "success", message: "No player names detected in payload" });
    }

    // 7. Match OCR names to DB players and prepare data (aggregated by player_id to avoid DB conflicts)
    const aggregatedPlayerKills = new Map<string, { team_id: string; kills: number }>();
    const affectedTeamIds = new Set<string>();
 
    for (const ocrP of ocrPlayers) {
      const normalizedOcrName = normalizeName(ocrP.name);
       
      const matchedDbPlayer = players.find(
        dbP => normalizeName(dbP.player_name) === normalizedOcrName
      );
       
      if (matchedDbPlayer) {
        const existing = aggregatedPlayerKills.get(matchedDbPlayer.id);
        if (existing) {
          existing.kills = Math.max(existing.kills, ocrP.kills);
        } else {
          aggregatedPlayerKills.set(matchedDbPlayer.id, {
            team_id: matchedDbPlayer.tournament_team_id,
            kills: ocrP.kills
          });
        }
        affectedTeamIds.add(matchedDbPlayer.tournament_team_id);
      }
    }

    const playerKillsToInsert = Array.from(aggregatedPlayerKills.entries()).map(([playerId, val]) => ({
      player_id: playerId,
      team_id: val.team_id,
      kills: val.kills
    }));

    // 8. Update database player kills using manual upsert logic (compatible with schemas missing UNIQUE constraints)
    if (playerKillsToInsert.length > 0) {
      const playerIds = playerKillsToInsert.map(p => p.player_id);
      
      // Query existing rows to find if we should insert or update, and fetch current kills
      const { data: existingPlayerResults } = await supabase
        .from("match_player_results")
        .select("id, player_id, kills")
        .eq("match_id", matchId)
        .in("player_id", playerIds);

      const existingPlayerMap = new Map<string, { id: string; kills: number }>(); // player_id -> { id, kills }
      existingPlayerResults?.forEach(r => {
        existingPlayerMap.set(r.player_id, { id: r.id, kills: r.kills || 0 });
      });

      const playerUpdates = [];
      const playerInserts = [];

      for (const p of playerKillsToInsert) {
        const existing = existingPlayerMap.get(p.player_id);
        if (existing) {
          // Update the database value with the incoming OCR value
          if (p.kills !== existing.kills) {
            playerUpdates.push({
              id: existing.id,
              match_id: matchId,
              team_id: p.team_id,
              player_id: p.player_id,
              kills: p.kills
            });
          }
        } else {
          playerInserts.push({
            match_id: matchId,
            team_id: p.team_id,
            player_id: p.player_id,
            kills: p.kills
          });
        }
      }

      if (playerInserts.length > 0) {
        const { error } = await supabase.from("match_player_results").insert(playerInserts);
        if (error) {
          console.error("Failed to insert player kills:", error);
          return NextResponse.json({ error: "Database error inserting player kills" }, { status: 500 });
        }
      }

      if (playerUpdates.length > 0) {
        const { error } = await supabase.from("match_player_results").upsert(playerUpdates);
        if (error) {
          console.error("Failed to update player kills:", error);
          return NextResponse.json({ error: "Database error updating player kills" }, { status: 500 });
        }
      }
    }

    // 9. Update team-level kills and points in match_results using manual upsert logic
    if (affectedTeamIds.size > 0) {
      // Get all current player kills for these teams in this match to aggregate
      const { data: currentDbPlayerKills } = await supabase
        .from("match_player_results")
        .select("team_id, kills")
        .eq("match_id", matchId)
        .in("team_id", Array.from(affectedTeamIds));

      // Get existing placements, penalty deductions, and record IDs to preserve them
      const { data: currentTeamResults } = await supabase
        .from("match_results")
        .select("id, team_id, placement, penalty_points, penalty_reason")
        .eq("match_id", matchId)
        .in("team_id", Array.from(affectedTeamIds));

      const placementMap = new Map<string, number>();
      const penaltyMap = new Map<string, { points: number; reason: string | null }>();
      const existingTeamRecordMap = new Map<string, string>(); // team_id -> record_id
      
      currentTeamResults?.forEach(tr => {
        placementMap.set(tr.team_id, tr.placement || 0);
        penaltyMap.set(tr.team_id, {
          points: tr.penalty_points || 0,
          reason: tr.penalty_reason || null,
        });
        existingTeamRecordMap.set(tr.team_id, tr.id);
      });

      const teamKillsMap = new Map<string, number>();
      currentDbPlayerKills?.forEach(pr => {
        const current = teamKillsMap.get(pr.team_id) || 0;
        teamKillsMap.set(pr.team_id, current + (pr.kills || 0));
      });

      const pointSystem = tournament.point_system || {};

      const teamInserts = [];
      const teamUpdates = [];

      for (const teamId of Array.from(affectedTeamIds)) {
        const teamKills = teamKillsMap.get(teamId) || 0;
        const placement = placementMap.get(teamId) || 0;
        const pen = penaltyMap.get(teamId) || { points: 0, reason: null };
        const points = calculateMatchPoints(placement, teamKills, pen.points, pointSystem);

        const recordId = existingTeamRecordMap.get(teamId);
        if (recordId) {
          teamUpdates.push({
            id: recordId,
            match_id: matchId,
            team_id: teamId,
            kills: teamKills,
            placement,
            points,
            penalty_points: pen.points,
            penalty_reason: pen.reason,
          });
        } else {
          teamInserts.push({
            match_id: matchId,
            team_id: teamId,
            kills: teamKills,
            placement,
            points
          });
        }
      }

      if (teamInserts.length > 0) {
        const { error } = await supabase.from("match_results").insert(teamInserts);
        if (error) {
          console.error("Failed to insert team results:", error);
          return NextResponse.json({ error: "Database error inserting team results" }, { status: 500 });
        }
      }

      if (teamUpdates.length > 0) {
        const { error } = await supabase.from("match_results").upsert(teamUpdates);
        if (error) {
          console.error("Failed to update team results:", error);
          return NextResponse.json({ error: "Database error updating team results" }, { status: 500 });
        }
      }
    }

    // 10. Update alive players status in point system if it's a live overlay screen
    if (screenType === "in_game_overlay") {
      const currentPointSystem = tournament.point_system || {};
      const alivePlayers = { ...(currentPointSystem.alive_players || {}) };

      let aliveChanged = false;
      for (const ocrP of ocrPlayers) {
        const normalizedOcrName = normalizeName(ocrP.name);
        const matchedDbPlayer = players.find(
          dbP => normalizeName(dbP.player_name) === normalizedOcrName
        );
        if (matchedDbPlayer && ocrP.alive !== undefined) {
          alivePlayers[matchedDbPlayer.id] = ocrP.alive;
          aliveChanged = true;
        }
      }

      if (aliveChanged) {
        const updatedPointSystem = { ...currentPointSystem, alive_players: alivePlayers };
        await supabase
          .from("tournaments")
          .update({ point_system: updatedPointSystem })
          .eq("id", tournament.id);
      }
    }

    // 11. Broadcast realtime update event to OBS overlays and live leaderboard
    await Promise.all([
      sendRealtimeBroadcast("overlay-updates", "update_data", { slug: tournament.slug }),
      sendRealtimeBroadcast(`live-leaderboard-${match.tournament_id}`, "score-update", {
        matchId,
        tournamentId: match.tournament_id,
        timestamp: Date.now(),
      }),
    ]);

    // 12. Purge caches to refresh website
    revalidateTag(`tournament_matches_${match.tournament_id}`);
    revalidateTag(`tournament_results_${match.tournament_id}`);
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    
    if (tournament.slug) {
      revalidatePath(`/tournaments/${tournament.slug}/matches`);
      revalidatePath(`/tournaments/${tournament.slug}/leaderboard`);
    }

    return NextResponse.json({
      status: "success",
      matched_players_count: playerKillsToInsert.length,
      affected_teams_count: affectedTeamIds.size
    });

  } catch (error) {
    console.error("Webhook endpoint exception:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
