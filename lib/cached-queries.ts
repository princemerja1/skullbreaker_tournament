import { unstable_cache, revalidateTag } from "next/cache";
import { createStaticClient, createServiceClient } from "@/lib/supabase/server";
import { filterSpouralTournaments, isSpouralTournament } from "@/lib/tournament-scope";

export function purgeCacheTag(tag: string) {
  revalidateTag(tag, { expire: 0 });
}

export function safeUnstableCache<T extends (...args: any[]) => Promise<any>>(
  fetcher: T,
  keyParts?: string[],
  options?: { revalidate?: number | false; tags?: string[] }
): T {
  const cachedFetcher = unstable_cache(fetcher, keyParts, options);
  return (async (...args: Parameters<T>) => {
    try {
      return await cachedFetcher(...args);
    } catch (error: any) {
      console.warn(
        `[cached-queries] unstable_cache failed for keys [${keyParts?.join(", ")}], falling back to direct fetch:`,
        error?.message || error
      );
      try {
        return await fetcher(...args);
      } catch (directError: any) {
        console.warn(
          `[cached-queries] direct fetch also failed for keys [${keyParts?.join(", ")}], returning fallback empty/null result:`,
          directError?.message || directError
        );
        const key = keyParts?.[0] || "";
        if (key.includes("list") || key.includes("players") || key.includes("tournaments") || key.includes("news")) {
          return [] as any;
        }
        return null;
      }
    }
  }) as T;
}

export const getCachedTournaments = safeUnstableCache(
  async () => {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("tournaments")
      .select("id, name, slug, game, status, max_teams, banner_url, prize_pool, entry_fee, start_date, format, point_system")
      .not("slug", "like", "%-admin")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return filterSpouralTournaments(data || []);
  },
  ["tournaments-list-spoural27"],
  { tags: ["tournaments"], revalidate: 60 }
);

export const getCachedTournamentsWithOrgs = safeUnstableCache(
  async () => {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("tournaments")
      .select(`
        id, name, slug, game, status, max_teams, banner_url, prize_pool, entry_fee, start_date, format, org_id, point_system,
        organizations (
          id, name, slug, logo_url, deal_status
        )
      `)
      .not("slug", "like", "%-admin")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      // Fall back to simple tournaments query if join fails
      return (await getCachedTournaments()).map(t => ({ ...t, org_id: null, organizations: null }));
    }

    return filterSpouralTournaments(data || []);
  },
  ["tournaments-list-with-orgs-spoural27"],
  { tags: ["tournaments", "organizations"], revalidate: 60 }
);

export const getCachedTournamentBySlug = (slug: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      const { data, error } = await supabase
        .from("tournaments")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      if (!isSpouralTournament(data)) return null;
      return data;
    },
    [`tournament-details-spoural27-${slug}`],
    { tags: ["tournaments", `tournament_${slug}`] }
  )();
};

export const getCachedVerifiedTeams = (tournamentId: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      const { data, error } = await supabase
        .from("tournament_teams")
        .select("id, team_name, logo_url, room_slot, is_disqualified, disqualification_reason")
        .eq("tournament_id", tournamentId)
        .eq("payment_status", "verified")
        .order("room_slot", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    [`tournament-teams-${tournamentId}`],
    { tags: [`tournament_teams_${tournamentId}`], revalidate: 30 }
  )();
};

export const getCachedMatches = (tournamentId: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      const { data, error } = await supabase
        .from("tournament_matches")
        .select("id, map_name, round_name, status, scheduled_time, match_day, stage_id, stage_group_id")
        .eq("tournament_id", tournamentId)
        .order("match_day", { ascending: true })
        .order("scheduled_time", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    [`tournament-matches-${tournamentId}`],
    { tags: [`tournament_matches_${tournamentId}`] }
  )();
};

export const getCachedTournamentPlayers = (tournamentId: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      // First, get verified teams (including DQ flag so DQ teams propagate to players)
      const { data: verifiedTeams, error: teamsError } = await supabase
        .from("tournament_teams")
        .select("id, is_disqualified")
        .eq("tournament_id", tournamentId)
        .eq("payment_status", "verified");
        
      if (teamsError) throw teamsError;
      const teamIds = verifiedTeams?.map(t => t.id) || [];
      if (teamIds.length === 0) return [];
      const dqTeamSet = new Set((verifiedTeams || []).filter((t: any) => t.is_disqualified).map((t: any) => t.id));

      const { data, error } = await supabase
        .from("tournament_players")
        .select("id, player_name, tournament_team_id, is_disqualified")
        .in("tournament_team_id", teamIds);
      if (error) throw error;
      return (data || []).map((p: any) => ({
        ...p,
        is_disqualified: Boolean(p.is_disqualified || dqTeamSet.has(p.tournament_team_id)),
      }));
    },
    [`tournament-players-${tournamentId}`],
    { tags: [`tournament_players_${tournamentId}`] }
  )();
};

export const getCachedTournamentResults = (tournamentId: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      // 1. Get completed or active match IDs
      const { data: matches, error: matchesError } = await supabase
        .from("tournament_matches")
        .select("id")
        .eq("tournament_id", tournamentId)
        .in("status", ["completed", "active"]);

      if (matchesError) throw matchesError;
      const matchIds = matches?.map(m => m.id) || [];
      if (matchIds.length === 0) return { teamResults: [], playerResults: [] };

      // 2. Fetch results in parallel
      const [resultsResponse, playerKillsResponse] = await Promise.all([
        supabase
          .from("match_results")
          .select("team_id, kills, points, placement, penalty_points, penalty_reason, match_id")
          .in("match_id", matchIds),
        supabase
          .from("match_player_results")
          .select("match_id, player_id, kills, team_id")
          .in("match_id", matchIds)
      ]);

      if (resultsResponse.error) throw resultsResponse.error;
      if (playerKillsResponse.error) throw playerKillsResponse.error;

      return {
        teamResults: resultsResponse.data || [],
        playerResults: playerKillsResponse.data || []
      };
    },
    [`tournament-results-${tournamentId}`],
    { tags: [`tournament_results_${tournamentId}`] }
  )();
};

export const getCachedNews = safeUnstableCache(
  async () => {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("content")
      .select("id, slug, title, content, thumbnail_url, published_at, created_at, type")
      .eq("type", "news")
      .order("published_at", { ascending: false })
      .limit(10);

    if (error) throw error;
    return data || [];
  },
  ["news-list"],
  { tags: ["news"] }
);

export const getCachedContentBySlug = (slug: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createStaticClient();
      const { data, error } = await supabase
        .from("content")
        .select("id, slug, type, title, content, thumbnail_url, published_at, created_at")
        .eq("slug", slug)
        .single();

      if (error && error.code !== "PGRST116") throw error; // Allow single not found
      return data || null;
    },
    [`content-${slug}`],
    { tags: [`content_${slug}`] }
  )();
};

export const getCachedTournamentStages = (tournamentId: string) => {
  return safeUnstableCache(
    async () => {
      const supabase = createServiceClient();
      const { data: stages, error } = await supabase
        .from("tournament_stages")
        .select(`
          *,
          stage_groups (
            id,
            stage_id,
            group_name,
            group_order,
            whatsapp_group_link,
            stage_group_teams (
              id,
              team_id,
              seed,
              is_bye,
              is_qualified,
              is_wildcard,
              qualification_rank,
              total_points,
              total_kills,
              tournament_teams (
                id,
                team_name,
                logo_url,
                captain_name,
                room_slot,
                payment_status,
                is_disqualified
              )
            )
          )
        `)
        .eq("tournament_id", tournamentId)
        .order("stage_order", { ascending: true });

      if (error) {
        console.error("Failed to fetch tournament stages:", error);
        return [];
      }
      return stages || [];
    },
    [`tournament-stages-${tournamentId}`],
    { tags: [`tournament_${tournamentId}_stages`], revalidate: 30 }
  )();
};

