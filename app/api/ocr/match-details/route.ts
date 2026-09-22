import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || request.headers.get("x-api-key");
    const apiKey = process.env.OCR_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Server authentication misconfigured" }, { status: 500 });
    }

    let providedKey = "";
    if (authHeader) {
      providedKey = (authHeader.startsWith("Bearer ") ? authHeader.substring(7) : authHeader).trim();
    }

    const provBuf = Buffer.from(providedKey, "utf-8");
    const apiBuf = Buffer.from(apiKey, "utf-8");
    const isAuthorized = provBuf.length === apiBuf.length && crypto.timingSafeEqual(provBuf, apiBuf);

    if (!isAuthorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const matchId = searchParams.get("match_id");

    if (!matchId) {
      return NextResponse.json({ error: "Missing match_id" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // Fetch match
    const { data: match, error: matchError } = await supabase
      .from("tournament_matches")
      .select("id, tournament_id")
      .eq("id", matchId)
      .single();

    if (matchError || !match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    // Fetch teams in this tournament
    const { data: teams, error: teamsError } = await supabase
      .from("tournament_teams")
      .select("id, team_name, room_slot")
      .eq("tournament_id", match.tournament_id)
      .eq("payment_status", "verified");

    if (teamsError || !teams) {
      return NextResponse.json({ error: "Failed to fetch teams" }, { status: 500 });
    }

    const teamIds = teams.map(t => t.id);
    if (teamIds.length === 0) {
      return NextResponse.json({ players: [], teams: [] });
    }

    // Fetch players
    const { data: players, error: playersError } = await supabase
      .from("tournament_players")
      .select("id, player_name, tournament_team_id")
      .in("tournament_team_id", teamIds);

    if (playersError || !players) {
      return NextResponse.json({ error: "Failed to fetch players" }, { status: 500 });
    }

    return NextResponse.json({
      match_id: matchId,
      tournament_id: match.tournament_id,
      teams,
      players
    });
  } catch (error) {
    console.error("OCR match details fetch error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
