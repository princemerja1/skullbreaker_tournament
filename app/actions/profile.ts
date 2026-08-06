"use server";

import { createServiceClient } from "@/lib/supabase/server";

export async function getUserProfiles(userId: string, userEmail?: string | null) {
  if (!userId) return [];
  const supabase = createServiceClient();

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const validUuids: string[] = [];

  if (uuidRegex.test(userId)) {
    validUuids.push(userId);
  }

  const targetEmail = emailRegex.test(userId) ? userId : userEmail;

  if (targetEmail) {
    try {
      const { data: authUsers } = await supabase
        .schema("auth")
        .from("users")
        .select("id")
        .eq("email", targetEmail.toLowerCase());

      if (authUsers && authUsers.length > 0) {
        authUsers.forEach((u) => {
          if (u.id && uuidRegex.test(u.id) && !validUuids.includes(u.id)) {
            validUuids.push(u.id);
          }
        });
      }
    } catch (authErr) {
      console.error("[getUserProfiles] Error resolving auth user email:", authErr);
    }
  }

  const teamsMap = new Map<string, any>();

  if (validUuids.length > 0) {
    const { data: teamsByUserId, error } = await supabase
      .from("tournament_teams")
      .select(`
        *,
        tournaments:tournaments!tournament_teams_tournament_id_fkey (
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
      .in("user_id", validUuids)
      .order("created_at", { ascending: false });

    if (!error && teamsByUserId) {
      teamsByUserId.forEach((team) => teamsMap.set(team.id, team));
    } else if (error) {
      console.error("[getUserProfiles] Error querying teams by user_id:", error);
    }
  }

  if (targetEmail) {
    const { data: teamsByCaptain, error: captainError } = await supabase
      .from("tournament_teams")
      .select(`
        *,
        tournaments:tournaments!tournament_teams_tournament_id_fkey (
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
      .ilike("captain_name", targetEmail)
      .order("created_at", { ascending: false });

    if (!captainError && teamsByCaptain) {
      for (const team of teamsByCaptain) {
        if (!teamsMap.has(team.id)) {
          teamsMap.set(team.id, team);
          if (validUuids.length > 0 && !team.user_id) {
            try {
              await supabase
                .from("tournament_teams")
                .update({ user_id: validUuids[0] })
                .eq("id", team.id);
            } catch {
              // Ignore background auto-heal updates if fails
            }
          }
        }
      }
    }
  }

  const result = Array.from(teamsMap.values());
  result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return result;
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
