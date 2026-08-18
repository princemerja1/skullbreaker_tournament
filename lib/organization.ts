import { createStaticClient } from "@/lib/supabase/server";
import { safeUnstableCache } from "@/lib/cached-queries";

export const getOrgTeams = safeUnstableCache(
  async () => {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("org_teams")
      .select(`
        *,
        org_players (*)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching org teams:", error);
      return [];
    }

    return data || [];
  },
  ["org-teams-rosters"],
  { tags: ["rosters", "organizations"], revalidate: 86400 }
);

export const getSponsors = safeUnstableCache(
  async () => {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("sponsors")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching sponsors:", error);
      return [];
    }

    return data || [];
  },
  ["platform-sponsors"],
  { tags: ["sponsors"], revalidate: 86400 }
);

export const getCreators = safeUnstableCache(
  async () => {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from("org_players")
      .select("*, org_teams(name)")
      .or("team_id.is.null,role.ilike.%creator%,role.ilike.%streamer%,role.ilike.%influencer%")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching creators:", error);
      return [];
    }

    return data || [];
  },
  ["platform-creators"],
  { tags: ["creators", "organizations"], revalidate: 86400 }
);
