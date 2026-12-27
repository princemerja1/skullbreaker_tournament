import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getPlacementPoints } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    // Auth: require admin session
    const userClient = await createClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const authSvc = createServiceClient();
    const { data: adminRole } = await authSvc.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (!adminRole) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const tournamentId = searchParams.get("tournamentId");

    if (!tournamentId) {
      return NextResponse.json({ error: "Missing tournamentId parameter" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // 1. Fetch tournament details
    const { data: tournament } = await supabase
      .from("tournaments")
      .select("name, game, prize_distribution")
      .eq("id", tournamentId)
      .single();

    if (!tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    // 2. Fetch matches, teams, results to calculate prize winners
    const { data: matches } = await supabase
      .from("tournament_matches")
      .select("id")
      .eq("tournament_id", tournamentId);
      
    const matchIds = matches?.map(m => m.id) || [];
    let prizeWinners: any[] = [];

    if (matchIds.length > 0) {
      const { data: teams } = await supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name")
        .eq("tournament_id", tournamentId)
        .eq("payment_status", "verified");
        
      const { data: results } = await supabase
        .from("match_results")
        .select("team_id, kills, points, placement")
        .in("match_id", matchIds);
        
      const teamStats = new Map();
      teams?.forEach(team => {
        teamStats.set(team.id, { ...team, total_points: 0, total_kills: 0, total_placement_points: 0 });
      });

      results?.forEach(result => {
        const team = teamStats.get(result.team_id);
        if (team) {
          team.total_points += result.points;
          team.total_kills += result.kills;
          team.total_placement_points += getPlacementPoints(result.placement || 0);
        }
      });

      const sortedWinners = Array.from(teamStats.values())
        .filter(t => t.total_points > 0 || t.total_kills > 0)
        .sort((a, b) => {
          if (b.total_points !== a.total_points) return b.total_points - a.total_points;
          if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
          return b.total_kills - a.total_kills;
        });

      // Parse prize distribution
      let prizeDistribution = tournament.prize_distribution;
      if (typeof prizeDistribution === "string") {
        try {
          prizeDistribution = JSON.parse(prizeDistribution);
        } catch {}
      }

      prizeWinners = sortedWinners.map((w, idx) => {
        const rank = idx + 1;
        let prize = null;
        if (prizeDistribution) {
          const config = (prizeDistribution as any)[String(rank)];
          if (config) {
            if (typeof config === "object") {
              prize = config.free_slot ? "Free Slot in Upcoming Tournament" : `₹${config.amount}`;
            } else {
              prize = `₹${config}`;
            }
          }
        }

        return {
          team_name: w.team_name,
          captain_name: w.captain_name,
          position: rank,
          prize: prize
        };
      }).filter(w => w.prize !== null);
    }

    // 3. AI Text Generation using Groq
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        title: `${tournament.name} Concluded!`,
        content: `The highly anticipated ${tournament.name} has officially come to an end. Congratulations to the winning teams for their stellar performance in ${tournament.game}!`,
        imageUrl: "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1000",
        winners: prizeWinners
      });
    }

    const winnersListText = prizeWinners.map(w => 
      `- Rank ${w.position}: Team ${w.team_name} (Captain: ${w.captain_name}) - Prize: ${w.prize}`
    ).join("\n");

    const prompt = `You are a professional esports journalist writing for CHARUSAT SPOURAL Esports. 
Write a short, engaging, hype-filled news article celebrating the winners of our latest tournament.

Tournament Name: ${tournament.name}
Game: ${tournament.game}

Here is the list of teams that placed on the podium and won prizes from the prize pool:
${winnersListText}

The team placed in Rank 1 is the overall Champion.

Output format:
Return JSON only with two keys:
"title": "A short, catchy, action-packed esports news headline celebrating the tournament champion"
"content": "A 3-paragraph news article. Hype up the champion team, describe their dominance, and congratulate the other prize winners as well. Describe the intensity of the competition. Keep it under 250 words, professional yet exciting."

Do not wrap in markdown code blocks. Do not explain. Return raw JSON.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq request failed: ${await response.text()}`);
    }

    const data = await response.json();
    const resultText = data?.choices?.[0]?.message?.content;
    const { title, content } = JSON.parse(resultText);

    // 4. Resolve a SteamGridDB banner image for the gameName
    let imageUrl = "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1000";
    const steamgridApiKey = process.env.STEAMGRIDDB_API_KEY;
    if (steamgridApiKey) {
      try {
        let searchGame = tournament.game;
        if (tournament.game.toLowerCase().trim() === "bgmi") {
          searchGame = "PUBG: Battlegrounds";
        }

        const searchUrl = `https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(searchGame)}`;
        const searchRes = await fetch(searchUrl, {
          headers: { "Authorization": `Bearer ${steamgridApiKey}` },
          cache: "no-store"
        });

        if (searchRes.ok) {
          const searchData = await searchRes.json();
          if (searchData.success && searchData.data && searchData.data.length > 0) {
            const gameId = searchData.data[0].id;
            // Fetch only heroes for news
            const heroesRes = await fetch(`https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`, {
              headers: { "Authorization": `Bearer ${steamgridApiKey}` },
              cache: "no-store"
            });
            if (heroesRes.ok) {
              const heroesData = await heroesRes.json();
              if (heroesData.success && heroesData.data && heroesData.data.length > 0) {
                const randomIndex = Math.floor(Math.random() * heroesData.data.length);
                imageUrl = heroesData.data[randomIndex].url;
              }
            }
          }
        }
      } catch (err) {
        console.error("Failed to query SteamGridDB during news preview:", err);
      }
    } else {
      // Local fallback mapping if SteamGridDB API key is missing
      const lower = tournament.game.toLowerCase();
      if (lower.includes("bgmi") || lower.includes("pubg")) {
        imageUrl = "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=1000";
      } else if (lower.includes("valorant")) {
        imageUrl = "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1000";
      } else if (lower.includes("free fire") || lower.includes("freefire")) {
        imageUrl = "https://images.unsplash.com/photo-1553481187-be93c21490a9?auto=format&fit=crop&q=80&w=1000";
      }
    }

    return NextResponse.json({
      title: title || `${tournament.name} Concluded!`,
      content: content || "",
      imageUrl,
      winners: prizeWinners
    });

  } catch (error: any) {
    console.error("Generate News Preview Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
