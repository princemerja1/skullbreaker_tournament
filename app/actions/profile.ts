"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";

export async function getUserProfiles(userId?: string, userEmail?: string | null) {
  const userClient = await createClient();
  const { data: { user: currentUser } } = await userClient.auth.getUser();

  if (!currentUser) return [];

  const supabase = createServiceClient();

  // If requesting profiles of a different user, verify caller is a platform admin
  const isTargetingOther = (userId && userId !== currentUser.id) || (userEmail && userEmail.toLowerCase() !== (currentUser.email || "").toLowerCase());
  if (isTargetingOther) {
    const { data: adminRole } = await supabase
      .from("admin_roles")
      .select("role")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (!adminRole) {
      // Ordinary users are locked to their own user ID and email
      userId = currentUser.id;
      userEmail = currentUser.email;
    }
  } else {
    userId = currentUser.id;
    userEmail = currentUser.email;
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const validUuids: string[] = [];

  if (userId && uuidRegex.test(userId)) {
    validUuids.push(userId);
  }

  const targetEmail = (userId && emailRegex.test(userId)) ? userId : userEmail;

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
          id,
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
          id,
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

export async function updateTeamRoster(
  teamId: string,
  userId: string,
  userEmail: string | null | undefined,
  players: { id?: string; player_name: string; is_substitute: boolean }[]
) {
  if (!teamId) {
    return { success: false, error: "Missing team identification." };
  }

  const userClient = await createClient();
  const { data: { user: currentUser } } = await userClient.auth.getUser();
  if (!currentUser) {
    return { success: false, error: "Unauthorized: Please log in." };
  }

  const supabase = createServiceClient();

  // 1. Fetch team to verify captain ownership and tournament status
  const { data: team, error: teamErr } = await supabase
    .from("tournament_teams")
    .select(`
      id,
      user_id,
      captain_name,
      tournament_id,
      tournaments:tournaments!tournament_teams_tournament_id_fkey (
        status,
        name
      )
    `)
    .eq("id", teamId)
    .single();

  if (teamErr || !team) {
    return { success: false, error: "Team not found." };
  }

  // 2. Authorization check: Must be team captain or admin
  const isOwnerByUserId = team.user_id && team.user_id === currentUser.id;
  const isOwnerByEmail = currentUser.email && team.captain_name && team.captain_name.toLowerCase() === currentUser.email.toLowerCase();

  let isAuthorized = isOwnerByUserId || isOwnerByEmail;
  if (!isAuthorized) {
    const { data: adminRole } = await supabase
      .from("admin_roles")
      .select("role")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    isAuthorized = !!adminRole;
  }

  if (!isAuthorized) {
    return { success: false, error: "Unauthorized: Only the team captain can edit the team roster." };
  }

  // 3. Tournament status check
  const tourneyStatus = (team as any).tournaments?.status;
  if (tourneyStatus === "completed") {
    return { success: false, error: "Roster cannot be edited for completed tournaments." };
  }

  // 4. Update / Upsert / Delete players
  try {
    for (const p of players) {
      const name = (p.player_name || "").trim();

      if (p.id) {
        if (p.is_substitute && !name) {
          // If substitute player name cleared, delete substitute row
          await supabase
            .from("tournament_players")
            .delete()
            .eq("id", p.id);
        } else if (name) {
          // Update player name
          await supabase
            .from("tournament_players")
            .update({ player_name: name })
            .eq("id", p.id)
            .eq("tournament_team_id", teamId);
        }
      } else if (name) {
        // Insert new player
        await supabase
          .from("tournament_players")
          .insert({
            tournament_team_id: teamId,
            player_name: name,
            is_substitute: p.is_substitute,
          });
      }
    }

    return { success: true };
  } catch (err: any) {
    console.error("[updateTeamRoster] Failed to update roster:", err);
    return { success: false, error: err.message || "Failed to update team roster." };
  }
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
