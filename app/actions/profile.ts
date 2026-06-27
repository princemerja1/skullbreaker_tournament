"use server";

import { createServiceClient } from "@/lib/supabase/server";

export async function getUserProfiles(userId: string) {
  const supabase = createServiceClient();
  const { data: teams } = await supabase
    .from("tournament_teams")
    .select(`
      *,
      tournaments (
        id,
        name,
        slug,
        game,
        format,
        status,
        start_date,
        whatsapp_group_link
      ),
      tournament_players (
        player_name,
        is_substitute
      )
    `)
    .eq("user_id", userId);

  return teams || [];
}

export async function getUserMatchHistory(teamIds: string[]) {
  if (!teamIds || teamIds.length === 0) return [];
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("match_results")
    .select(`
      *,
      tournament_matches (
        round_name,
        map_name,
        scheduled_time,
        status,
        tournaments (name, game)
      )
    `)
    .in("team_id", teamIds)
    .order("created_at", { ascending: false });

  return data || [];
}
