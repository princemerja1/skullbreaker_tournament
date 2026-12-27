import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";
import { filterSpouralTournaments } from "@/lib/tournament-scope";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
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

    // Force revalidate tournaments cache tag to flush stale database caches
    revalidateTag("tournaments");

    const supabase = createServiceClient();
    
    // Fetch SPOURAL'27 tournament and its matches
    const { data: rawTournaments, error: tErr } = await supabase
      .from("tournaments")
      .select("id, name, slug, game, status, point_system")
      .order("created_at", { ascending: false });

    if (tErr || !rawTournaments) {
      return NextResponse.json({ error: "Failed to fetch tournaments" }, { status: 500 });
    }

    const tournaments = filterSpouralTournaments(rawTournaments);
    const tIds = tournaments.map(t => t.id);
    if (tIds.length === 0) {
      return NextResponse.json({ tournaments: [] });
    }
    const { data: matches, error: mErr } = await supabase
      .from("tournament_matches")
      .select("id, tournament_id, round_name, map_name, status, match_day")
      .in("tournament_id", tIds)
      .order("created_at", { ascending: false });

    if (mErr || !matches) {
      return NextResponse.json({ error: "Failed to fetch matches" }, { status: 500 });
    }

    // Group matches by tournament
    const result = tournaments.map(t => ({
      ...t,
      matches: matches.filter(m => m.tournament_id === t.id)
    }));

    return NextResponse.json({ tournaments: result });
  } catch (error) {
    console.error("OCR active matches fetch error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
