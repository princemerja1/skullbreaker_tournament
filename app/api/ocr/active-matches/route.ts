import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization") || request.headers.get("x-api-key");
    const apiKey = process.env.OCR_API_KEY || "secret_key_123";
    let providedKey = "";
    if (authHeader) {
      providedKey = authHeader.startsWith("Bearer ") ? authHeader.substring(7) : authHeader;
    }
    if (providedKey !== apiKey) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Force revalidate tournaments cache tag to flush stale database caches
    revalidateTag("tournaments");

    const supabase = createServiceClient();
    
    // Fetch tournaments and their matches
    const { data: tournaments, error: tErr } = await supabase
      .from("tournaments")
      .select("id, name, slug, game, status")
      .order("created_at", { ascending: false });

    if (tErr || !tournaments) {
      return NextResponse.json({ error: "Failed to fetch tournaments" }, { status: 500 });
    }

    const tIds = tournaments.map(t => t.id);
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
