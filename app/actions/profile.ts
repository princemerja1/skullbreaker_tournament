"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isSpouralTournament } from "@/lib/tournament-scope";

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
          whatsapp_group_link,
          is_multi_stage,
          point_system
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
          whatsapp_group_link,
          is_multi_stage,
          point_system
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

  const result = Array.from(teamsMap.values()).filter((team) =>
    isSpouralTournament(team.tournaments)
  );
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

import { QualifierJourney, StageJourneyNode, MatchCredential } from "@/types/qualifier";

export async function getUserMatchHistory(teamIds: string[]) {
  if (!teamIds || teamIds.length === 0) return [];
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("match_results")
    .select(`
      *,
      tournament_matches (
        id,
        round_name,
        map_name,
        scheduled_time,
        status,
        match_day,
        stage_id,
        stage_group_id,
        tournament_stages ( stage_name, stage_order, stage_type ),
        stage_groups ( group_name ),
        tournaments (name, game)
      )
    `)
    .in("team_id", teamIds)
    .order("created_at", { ascending: false });

  return data || [];
}

/**
 * Fetch the multi-stage progression / qualifier journey for a given team
 */
export async function getUserQualifierJourney(teamId: string): Promise<QualifierJourney | null> {
  if (!teamId) return null;
  const supabase = createServiceClient();

  // 1. Fetch team along with tournament
  const { data: team, error: teamErr } = await supabase
    .from("tournament_teams")
    .select(`
      id,
      tournament_id,
      tournaments!tournament_teams_tournament_id_fkey (
        id,
        is_multi_stage,
        status
      )
    `)
    .eq("id", teamId)
    .single();

  if (teamErr || !team || !(team as any).tournaments?.is_multi_stage) {
    return null;
  }

  const tournamentId = team.tournament_id;

  // 2. Fetch all stages of this tournament ordered by stage_order
  const { data: stages, error: stagesErr } = await supabase
    .from("tournament_stages")
    .select(`
      id,
      stage_name,
      stage_order,
      stage_type,
      status,
      qualify_count,
      whatsapp_group_link
    `)
    .eq("tournament_id", tournamentId)
    .order("stage_order", { ascending: true });

  if (stagesErr || !stages || stages.length === 0) {
    return {
      team_id: teamId,
      tournament_id: tournamentId,
      stages: [],
      current_stage_index: -1,
      overall_status: "awaiting_draw",
    };
  }

  // 3. For each stage, fetch the group the team was drawn in (if any)
  const stageNodes: StageJourneyNode[] = [];

  for (const stage of stages) {
    // Find if team is in stage_group_teams for this stage
    const { data: sgtList } = await supabase
      .from("stage_group_teams")
      .select(`
        id,
        seed,
        qualification_rank,
        is_qualified,
        total_points,
        total_kills,
        wwcd_count,
        matches_played,
        stage_group_id,
        stage_groups!stage_group_teams_stage_group_id_fkey (
          id,
          group_name,
          whatsapp_group_link,
          stage_id
        )
      `)
      .eq("team_id", teamId)
      .eq("is_bye", false);

    // Filter to the sgt record that belongs to this stage
    const matchingSgt = (sgtList || []).find(
      (s: any) => s.stage_groups?.stage_id === stage.id
    );

    let groupId: string | null = null;
    let groupName: string | null = null;
    let seed: number | null = null;
    let qualificationRank: number | null = null;
    let isQualified: boolean | null = null;
    let totalPoints = 0;
    let totalKills = 0;
    let wwcdCount = 0;
    let matchesPlayed = 0;
    let totalMatchesInGroup = 0;
    let completedMatchesInGroup = 0;
    let whatsappLink = stage.whatsapp_group_link || null;

    if (matchingSgt) {
      groupId = matchingSgt.stage_group_id;
      groupName = (matchingSgt as any).stage_groups?.group_name || null;
      seed = matchingSgt.seed;
      qualificationRank = matchingSgt.qualification_rank;
      isQualified = matchingSgt.is_qualified;
      totalPoints = matchingSgt.total_points || 0;
      totalKills = matchingSgt.total_kills || 0;
      wwcdCount = matchingSgt.wwcd_count || 0;
      matchesPlayed = matchingSgt.matches_played || 0;
      if ((matchingSgt as any).stage_groups?.whatsapp_group_link) {
        whatsappLink = (matchingSgt as any).stage_groups.whatsapp_group_link;
      }

      if (groupId) {
        // Fetch matches count for this group
        const { data: matches } = await supabase
          .from("tournament_matches")
          .select("id, status")
          .eq("stage_group_id", groupId);

        if (matches) {
          totalMatchesInGroup = matches.length;
          completedMatchesInGroup = matches.filter((m) => m.status === "completed").length;
        }
      }
    }

    stageNodes.push({
      stage_id: stage.id,
      stage_name: stage.stage_name,
      stage_order: stage.stage_order,
      stage_type: stage.stage_type,
      stage_status: stage.status,
      group_id: groupId,
      group_name: groupName,
      seed,
      qualification_rank: qualificationRank,
      is_qualified: isQualified,
      total_points: totalPoints,
      total_kills: totalKills,
      wwcd_count: wwcdCount,
      matches_played: matchesPlayed,
      total_matches_in_group: totalMatchesInGroup,
      completed_matches_in_group: completedMatchesInGroup,
      whatsapp_group_link: whatsappLink,
    });
  }

  // Determine current active stage index
  // First stage that is ongoing or in group_draw
  let currentStageIndex = stageNodes.findIndex(
    (s) => s.stage_status === "ongoing" || s.stage_status === "group_draw"
  );

  if (currentStageIndex === -1) {
    // If all completed, point to the last one; if all pending, point to first
    const hasAnyCompleted = stageNodes.some((s) => s.stage_status === "completed");
    if (hasAnyCompleted) {
      currentStageIndex = stageNodes.length - 1;
    } else {
      currentStageIndex = 0;
    }
  }

  // Determine overall status
  let overallStatus: QualifierJourney["overall_status"] = "awaiting_draw";
  const currentNode = stageNodes[currentStageIndex];

  if (!currentNode || !currentNode.group_id) {
    overallStatus = "awaiting_draw";
  } else if (currentNode.stage_status === "ongoing" || currentNode.stage_status === "group_draw") {
    overallStatus = "in_progress";
  } else if (currentNode.stage_status === "completed") {
    const isFinalStage = currentStageIndex === stageNodes.length - 1;
    if (currentNode.is_qualified === true) {
      overallStatus = isFinalStage ? "champion" : "qualified";
    } else if (currentNode.is_qualified === false) {
      overallStatus = "eliminated";
    } else {
      overallStatus = "in_progress";
    }
  }

  return {
    team_id: teamId,
    tournament_id: tournamentId,
    stages: stageNodes,
    current_stage_index: currentStageIndex,
    overall_status: overallStatus,
  };
}

/**
 * Fetch live match credentials for the captain of a team in an active stage group
 */
export async function getTeamGroupCredentials(
  teamId: string,
  stageGroupId: string
): Promise<MatchCredential[]> {
  if (!teamId || !stageGroupId) return [];

  const userClient = await createClient();
  const { data: { user: currentUser } } = await userClient.auth.getUser();
  if (!currentUser) return [];

  const supabase = createServiceClient();

  // 1. Authorization check: user must be captain or platform admin
  const { data: team, error: teamErr } = await supabase
    .from("tournament_teams")
    .select("id, user_id, captain_name")
    .eq("id", teamId)
    .single();

  if (teamErr || !team) return [];

  const isOwnerByUserId = team.user_id && team.user_id === currentUser.id;
  const isOwnerByEmail =
    currentUser.email &&
    team.captain_name &&
    team.captain_name.toLowerCase() === currentUser.email.toLowerCase();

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
    return [];
  }

  // 2. Fetch matches for this group
  const { data: matches, error: matchErr } = await supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, match_day, scheduled_time, room_id, room_pass, status")
    .eq("stage_group_id", stageGroupId)
    .order("scheduled_time", { ascending: true });

  if (matchErr || !matches) return [];

  const now = new Date().getTime();
  const thirtyMinMs = 30 * 60 * 1000;

  return matches.map((m: any) => {
    let roomId = m.room_id;
    let roomPass = m.room_pass;

    // Mask credentials if match is completed or scheduled too far in advance
    if (m.status === "completed") {
      roomId = null;
      roomPass = null;
    } else if (m.status === "pending" && m.scheduled_time) {
      const matchTime = new Date(m.scheduled_time).getTime();
      const isWithinWindow = Math.abs(matchTime - now) <= thirtyMinMs || matchTime <= now;
      if (!isWithinWindow) {
        roomId = null;
        roomPass = null;
      }
    }

    return {
      match_id: m.id,
      round_name: m.round_name,
      map_name: m.map_name,
      match_day: m.match_day,
      scheduled_time: m.scheduled_time,
      room_id: roomId,
      room_pass: roomPass,
      status: m.status,
    };
  });
}
