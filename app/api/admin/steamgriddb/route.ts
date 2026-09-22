import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    // Auth: require admin session
    const userClient = await createClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const svc = createServiceClient();
    const { data: adminRole } = await svc.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (!adminRole) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query");

    if (!query) {
      return NextResponse.json({ error: "Missing query parameter" }, { status: 400 });
    }

    const apiKey = process.env.STEAMGRIDDB_API_KEY;
    if (!apiKey) {
      // Fallback: return a random gaming-related Unsplash image if no API key is provided
      const fallbacks: Record<string, string[]> = {
        bgmi: [
          "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=1000",
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1000"
        ],
        pubg: [
          "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=1000"
        ],
        valorant: [
          "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1000",
          "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&q=80&w=1000"
        ],
        freefire: [
          "https://images.unsplash.com/photo-1553481187-be93c21490a9?auto=format&fit=crop&q=80&w=1000"
        ]
      };

      const lowerQuery = query.toLowerCase();
      let matchedImages = fallbacks.bgmi;
      if (lowerQuery.includes("valorant")) {
        matchedImages = fallbacks.valorant;
      } else if (lowerQuery.includes("free fire") || lowerQuery.includes("freefire")) {
        matchedImages = fallbacks.freefire;
      }

      const randomImg = matchedImages[Math.floor(Math.random() * matchedImages.length)];
      return NextResponse.json({ url: randomImg, source: "fallback-unsplash" });
    }

    const onlyHeroes = searchParams.get("onlyHeroes") === "true";

    // 1. Search SteamGridDB for the game
    let searchGame = query;
    if (query.toLowerCase().trim() === "bgmi") {
      searchGame = "PUBG: Battlegrounds";
    }

    const searchUrl = `https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(searchGame)}`;
    const searchRes = await fetch(searchUrl, {
      headers: {
        "Authorization": `Bearer ${apiKey}`
      },
      cache: "no-store"
    });

    if (!searchRes.ok) {
      throw new Error(`SteamGridDB search failed: ${await searchRes.text()}`);
    }

    const searchData = await searchRes.json();
    if (!searchData.success || !searchData.data || searchData.data.length === 0) {
      return NextResponse.json({ error: `No games found matching: ${query}` }, { status: 404 });
    }

    // Match the best game ID (usually the first result)
    const gameId = searchData.data[0].id;

    let imagesList: any[] = [];

    if (onlyHeroes) {
      // Fetch only heroes (landscape banners)
      const heroesRes = await fetch(`https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        cache: "no-store"
      });
      if (heroesRes.ok) {
        const heroesData = await heroesRes.json();
        if (heroesData.success && heroesData.data) {
          imagesList = heroesData.data;
        }
      }
    } else {
      // Fetch both heroes (banners) and grids (capsules) in parallel
      const [heroesRes, gridsRes] = await Promise.all([
        fetch(`https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`, {
          headers: { "Authorization": `Bearer ${apiKey}` },
          cache: "no-store"
        }),
        fetch(`https://www.steamgriddb.com/api/v2/grids/game/${gameId}`, {
          headers: { "Authorization": `Bearer ${apiKey}` },
          cache: "no-store"
        })
      ]);

      if (heroesRes.ok) {
        const heroesData = await heroesRes.json();
        if (heroesData.success && heroesData.data) {
          imagesList = imagesList.concat(heroesData.data);
        }
      }

      if (gridsRes.ok) {
        const gridsData = await gridsRes.json();
        if (gridsData.success && gridsData.data) {
          imagesList = imagesList.concat(gridsData.data);
        }
      }
    }

    if (imagesList.length === 0) {
      return NextResponse.json({ error: `No images found for game: ${query}` }, { status: 404 });
    }

    // Pick a random image URL from the list
    const randomIndex = Math.floor(Math.random() * imagesList.length);
    const selectedImage = imagesList[randomIndex].url;

    return NextResponse.json({ url: selectedImage, source: "steamgriddb", gameName: searchData.data[0].name });
  } catch (error: any) {
    console.error("SteamGridDB Proxy Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
