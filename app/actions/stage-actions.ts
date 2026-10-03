"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/admin-guard";
import { revalidatePath } from "next/cache";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";
import { calculateGroupDistribution, autoGenerateStagePipeline } from "@/lib/tournament-templates";
import type { StageType, SeedingMethod, StageStatus } from "@/types";
import {
  validateStageTransition,
  applyTieBreakers,
  detectCutoffTies,
  aggregateGroupScores,
} from "@/lib/qualifier-engine";
import { logAuditEvent } from "@/lib/audit-log";

/**
 * Add a new stage to a tournament
 */
export async function addTournamentStage(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const tournamentId = formData.get("tournament_id") as string;
  const stageName = (formData.get("stage_name") as string)?.trim();
  const stageType = (formData.get("stage_type") as StageType) || "qualifier";
  const teamsPerGroup = parseInt(formData.get("teams_per_group") as string) || 16;
  const qualifyCountRaw = formData.get("qualify_count") as string;
  const qualifyCount = qualifyCountRaw ? parseInt(qualifyCountRaw) : null;
  const seedingMethod = (formData.get("seeding_method") as SeedingMethod) || "random";
  const pointsCarryForward = formData.get("points_carry_forward") === "true";
  const whatsappGroupLink = (formData.get("whatsapp_group_link") as string)?.trim() || null;

  if (!tournamentId || !stageName) {
    throw new Error("Tournament ID and Stage Name are required");
  }

  // Find max existing stage_order
  const { data: existingStages } = await supabase
    .from("tournament_stages")
    .select("stage_order")
    .eq("tournament_id", tournamentId)
    .order("stage_order", { ascending: false })
    .limit(1);

  const nextOrder = existingStages && existingStages.length > 0 ? existingStages[0].stage_order + 1 : 1;

  const { data: stage, error } = await supabase
    .from("tournament_stages")
    .insert({
      tournament_id: tournamentId,
      stage_order: nextOrder,
      stage_name: stageName,
      stage_type: stageType,
      teams_per_group: teamsPerGroup,
      qualify_count: qualifyCount,
      seeding_method: seedingMethod,
      points_carry_forward: pointsCarryForward,
      whatsapp_group_link: whatsappGroupLink,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("Failed to add stage:", error);
    throw new Error(`Failed to add stage: ${error.message}`);
  }

  // Revalidate caches and paths
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return stage;
}

/**
 * Update an existing tournament stage
 */
export async function updateTournamentStage(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const stageId = formData.get("stage_id") as string;
  const stageName = (formData.get("stage_name") as string)?.trim();
  const stageType = (formData.get("stage_type") as StageType) || "qualifier";
  const teamsPerGroup = parseInt(formData.get("teams_per_group") as string) || 16;
  const qualifyCountRaw = formData.get("qualify_count") as string;
  const qualifyCount = qualifyCountRaw ? parseInt(qualifyCountRaw) : null;
  const seedingMethod = (formData.get("seeding_method") as SeedingMethod) || "random";
  const pointsCarryForward = formData.get("points_carry_forward") === "true";
  const whatsappGroupLink = (formData.get("whatsapp_group_link") as string)?.trim() || null;

  if (!stageId || !stageName) {
    throw new Error("Stage ID and Stage Name are required");
  }

  const { data: stage, error } = await supabase
    .from("tournament_stages")
    .update({
      stage_name: stageName,
      stage_type: stageType,
      teams_per_group: teamsPerGroup,
      qualify_count: qualifyCount,
      seeding_method: seedingMethod,
      points_carry_forward: pointsCarryForward,
      whatsapp_group_link: whatsappGroupLink,
      updated_at: new Date().toISOString(),
    })
    .eq("id", stageId)
    .select("id, tournament_id")
    .single();

  if (error) {
    console.error("Failed to update stage:", error);
    throw new Error(`Failed to update stage: ${error.message}`);
  }

  const tournamentId = stage.tournament_id;
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

/**
 * Delete a tournament stage
 */
export async function deleteTournamentStage(stageId: string, tournamentId: string) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // Find all matches linked to this stage or its stage groups
  const { data: stageGroups } = await supabase
    .from("stage_groups")
    .select("id")
    .eq("stage_id", stageId);
  const groupIds = (stageGroups || []).map((g) => g.id);

  let matchQuery = supabase.from("tournament_matches").select("id").eq("stage_id", stageId);
  const { data: stageMatches } = await matchQuery;

  let groupMatches: { id: string }[] = [];
  if (groupIds.length > 0) {
    const { data: gMatches } = await supabase
      .from("tournament_matches")
      .select("id")
      .in("stage_group_id", groupIds);
    groupMatches = gMatches || [];
  }

  const allMatchIds = Array.from(
    new Set([
      ...(stageMatches || []).map((m) => m.id),
      ...groupMatches.map((m) => m.id),
    ])
  );

  // Clean up match results, match player results, and matches
  if (allMatchIds.length > 0) {
    await supabase.from("match_player_results").delete().in("match_id", allMatchIds);
    await supabase.from("match_results").delete().in("match_id", allMatchIds);
    await supabase.from("tournament_matches").delete().in("id", allMatchIds);
  }

  // Also clean up any stage groups and snapshots if not covered by CASCADE
  if (groupIds.length > 0) {
    await supabase.from("stage_group_teams").delete().in("stage_group_id", groupIds);
    await supabase.from("stage_groups").delete().in("id", groupIds);
  }

  const { error } = await supabase
    .from("tournament_stages")
    .delete()
    .eq("id", stageId);

  if (error) {
    console.error("Failed to delete stage:", error);
    throw new Error(`Failed to delete stage: ${error.message}`);
  }

  // Renumber remaining stages
  const { data: remainingStages } = await supabase
    .from("tournament_stages")
    .select("id")
    .eq("tournament_id", tournamentId)
    .order("stage_order", { ascending: true });

  if (remainingStages && remainingStages.length > 0) {
    for (let i = 0; i < remainingStages.length; i++) {
      await supabase
        .from("tournament_stages")
        .update({ stage_order: i + 1 })
        .eq("id", remainingStages[i].id);
    }
  }

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

/**
 * Update the status of a stage (pending -> group_draw -> ongoing -> completed).
 * If status is 'completed', qualified teams from the groups automatically advance to the
 * next stage, with groups randomly defined and any remaining open slots assigned as byes.
 */
export async function updateStageStatus(stageId: string, tournamentId: string, status: StageStatus) {
  const admin = await requirePlatformAdmin();
  const supabase = createServiceClient();
  const actor = admin.user;

  // 1. Fetch current stage status
  const { data: currentStage, error: fetchErr } = await supabase
    .from("tournament_stages")
    .select("id, stage_order, stage_name, status, qualify_count")
    .eq("id", stageId)
    .single();

  if (fetchErr || !currentStage) {
    throw new Error(`Stage not found: ${fetchErr?.message || stageId}`);
  }

  const prevStatus = currentStage.status as StageStatus;

  // 2. Validate state machine transition
  const validation = validateStageTransition(prevStatus, status);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // 3. Guard condition: Reopening a completed stage requires superadmin
  if (prevStatus === "completed" && status === "ongoing") {
    if (admin.role !== "superadmin") {
      throw new Error("Reopening a completed stage requires superadmin privileges.");
    }
  }

  // 4. Guard condition: Completing a stage requires at least one match with results
  if (status === "completed") {
    const { data: matches } = await supabase
      .from("tournament_matches")
      .select("id")
      .eq("stage_id", stageId)
      .eq("status", "completed")
      .limit(1);

    if (!matches || matches.length === 0) {
      throw new Error("Cannot complete stage: at least one match must be completed.");
    }
  }

  const { error } = await supabase
    .from("tournament_stages")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", stageId);

  if (error) {
    console.error("Failed to update stage status:", error);
    throw new Error(`Failed to update stage status: ${error.message}`);
  }

  // Record audit log
  await logAuditEvent({
    actor_id: actor.id,
    actor_email: actor.email,
    action: "stage_status_changed",
    entity_type: "stage",
    entity_id: stageId,
    tournament_id: tournamentId,
    previous_state: { status: prevStatus },
    new_state: { status },
    metadata: { stage_name: currentStage.stage_name },
  });

  // When stage is marked as 'completed', automatically promote qualified teams to the next stage
  if (status === "completed") {
    try {
      // 1. Check if there is a next stage
      const { data: currentStage } = await supabase
        .from("tournament_stages")
        .select("id, stage_order, qualify_count")
        .eq("id", stageId)
        .single();

      if (currentStage) {
        const { data: nextStage } = await supabase
          .from("tournament_stages")
          .select("id, stage_order, stage_name, teams_per_group")
          .eq("tournament_id", tournamentId)
          .gt("stage_order", currentStage.stage_order)
          .order("stage_order", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (nextStage) {
          // If no teams are marked qualified yet, auto-qualify based on cutoff or qualify_count
          const { data: existingQualified } = await supabase
            .from("stage_group_teams")
            .select("id")
            .in(
              "stage_group_id",
              (await supabase.from("stage_groups").select("id").eq("stage_id", stageId)).data?.map((g) => g.id) || []
            )
            .eq("is_qualified", true);

          if (!existingQualified || existingQualified.length === 0) {
            const cutoff = currentStage.qualify_count || 4;
            await autoQualifyStageTeams(stageId, tournamentId, cutoff);
          }

          // Advance with random distribution and byes
          await promoteQualifiedTeamsToNextStage(stageId, tournamentId, { random: true, fillByes: true });
        }
      }
    } catch (autoAdvErr) {
      console.error("Auto advance on stage completion notice:", autoAdvErr);
    }
  }

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

/**
 * Update individual stage group status or complete a group
 */
export async function updateStageGroupStatus(groupId: string, tournamentId: string, status: string) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // stage_groups status can be updated if column exists, or we touch updated_at
  const { error } = await supabase
    .from("stage_groups")
    .update({ status: status } as any)
    .eq("id", groupId);

  if (error) {
    // If column doesn't exist, ignore cleanly
    console.warn("Could not update stage group status:", error.message);
  }

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}/groups/${groupId}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  return { success: true };
}

/**
 * Generate groups and assign teams for a stage
 * For Stage 1 (order 1), teams come from verified registered teams.
 * For subsequent stages (order > 1), teams come from qualified teams of the previous stage.
 */
export async function generateStageGroups(
  stageId: string,
  tournamentId: string,
  options?: { previewOnly?: boolean }
) {
  const admin = await requirePlatformAdmin();
  const supabase = createServiceClient();
  const actor = admin.user;

  // 1. Fetch the target stage
  const { data: targetStage, error: stageErr } = await supabase
    .from("tournament_stages")
    .select("*")
    .eq("id", stageId)
    .single();

  if (stageErr || !targetStage) {
    throw new Error("Stage not found");
  }

  // 2. Fetch the eligible teams
  let teamsToDistribute: { id: string; seed?: number }[] = [];

  if (targetStage.stage_order === 1) {
    // Stage 1: Get all verified tournament teams
    const { data: verifiedTeams, error: teamsErr } = await supabase
      .from("tournament_teams")
      .select("id, room_slot")
      .eq("tournament_id", tournamentId)
      .eq("payment_status", "verified")
      .eq("is_disqualified", false);

    if (teamsErr || !verifiedTeams || verifiedTeams.length === 0) {
      throw new Error("No verified teams available to draw groups for this tournament.");
    }

    teamsToDistribute = verifiedTeams.map((t) => ({
      id: t.id,
      seed: t.room_slot ?? undefined,
    }));
  } else {
    // Stage > 1: Get qualified teams from the immediate previous stage
    const { data: prevStage } = await supabase
      .from("tournament_stages")
      .select("id, status, stage_name")
      .eq("tournament_id", tournamentId)
      .eq("stage_order", targetStage.stage_order - 1)
      .single();

    if (!prevStage) {
      throw new Error("Previous stage not found to pull qualified teams from.");
    }

    if (prevStage.status !== "completed") {
      throw new Error(
        `Cannot draw groups for Stage ${targetStage.stage_order} ("${targetStage.stage_name}"): previous stage "${prevStage.stage_name}" is currently "${prevStage.status}". Upstream stage must be completed and qualified teams finalized first.`
      );
    }

    // Get previous stage groups
    const { data: prevGroups } = await supabase
      .from("stage_groups")
      .select("id")
      .eq("stage_id", prevStage.id);

    const prevGroupIds = (prevGroups || []).map((g) => g.id);

    if (prevGroupIds.length === 0) {
      throw new Error("Previous stage has no groups generated yet.");
    }

    // Get teams that are marked as qualified from those groups
    const { data: qualifiedGroupTeams, error: qErr } = await supabase
      .from("stage_group_teams")
      .select("team_id, qualification_rank, total_points")
      .in("stage_group_id", prevGroupIds)
      .eq("is_qualified", true);

    if (qErr || !qualifiedGroupTeams || qualifiedGroupTeams.length === 0) {
      throw new Error("No teams have been marked as qualified from the previous stage yet.");
    }

    // Rank / seed based on qualification rank or total points
    teamsToDistribute = qualifiedGroupTeams.map((t, idx) => ({
      id: t.team_id,
      seed: t.qualification_rank ?? idx + 1,
    }));
  }

  // Calculate distribution using the algorithm
  const distribution = calculateGroupDistribution(
    teamsToDistribute,
    targetStage.teams_per_group || 16,
    targetStage.seeding_method || "random"
  );

  if (distribution.length === 0) {
    throw new Error("Could not calculate group distribution.");
  }

  // If previewOnly is requested, return preview without any database mutations
  if (options?.previewOnly) {
    const teamIds = teamsToDistribute.map((t) => t.id);
    const { data: teamsData } = await supabase
      .from("tournament_teams")
      .select("id, team_name, logo_url")
      .in("id", teamIds);

    const teamMap = new Map((teamsData || []).map((t) => [t.id, t]));

    const enrichedDistribution = distribution.map((grp) => ({
      ...grp,
      teams: grp.teams.map((t) => ({
        ...t,
        team_name: teamMap.get(t.teamId)?.team_name || "Unknown Team",
        logo_url: teamMap.get(t.teamId)?.logo_url || null,
      })),
    }));

    return {
      success: true,
      preview: true,
      groupsCount: distribution.length,
      teamsCount: teamsToDistribute.length,
      distribution: enrichedDistribution,
    };
  }

  // 3. Clear existing groups and group teams for this stage if regenerating
  const { data: existingGroups } = await supabase
    .from("stage_groups")
    .select("id")
    .eq("stage_id", stageId);

  if (existingGroups && existingGroups.length > 0) {
    const existingGroupIds = existingGroups.map((g) => g.id);
    // Unlink any tournament_matches that reference these stage_groups to prevent FK constraint blocking
    await supabase
      .from("tournament_matches")
      .update({ stage_group_id: null })
      .in("stage_group_id", existingGroupIds);

    const { error: teamDelErr } = await supabase
      .from("stage_group_teams")
      .delete()
      .in("stage_group_id", existingGroupIds);
    if (teamDelErr) {
      console.error("Failed to delete stage_group_teams:", teamDelErr);
    }

    const { error: grpDelErr } = await supabase
      .from("stage_groups")
      .delete()
      .eq("stage_id", stageId);
    if (grpDelErr) {
      console.error("Failed to delete stage_groups:", grpDelErr);
      throw new Error(`Failed to delete existing groups: ${grpDelErr.message}`);
    }
  }

  // 4. Insert stage_groups and stage_group_teams (NOTE: original tournament_teams.room_slot is PRESERVED)
  for (const group of distribution) {
    const { data: insertedGroup, error: grpErr } = await supabase
      .from("stage_groups")
      .insert({
        stage_id: stageId,
        group_name: group.groupName,
        group_order: group.groupIndex + 1,
        whatsapp_group_link: targetStage.whatsapp_group_link || null,
      })
      .select()
      .single();

    if (grpErr || !insertedGroup) {
      console.error("Failed to insert group:", grpErr);
      throw new Error(`Failed to create group ${group.groupName}: ${grpErr?.message}`);
    }

    if (group.teams.length > 0) {
      const groupTeamRows = group.teams.map((t) => ({
        stage_group_id: insertedGroup.id,
        team_id: t.teamId,
        seed: t.seed,
        is_bye: false,
        is_qualified: null,
        is_wildcard: false,
      }));

      const { error: teamInsertErr } = await supabase
        .from("stage_group_teams")
        .insert(groupTeamRows);

      if (teamInsertErr) {
        console.error("Failed to insert group teams:", teamInsertErr);
        throw new Error(`Failed to add teams to group ${group.groupName}`);
      }
    }
  }

  // 5. Update stage status to 'ongoing' or 'group_draw'
  await supabase
    .from("tournament_stages")
    .update({ status: "ongoing", updated_at: new Date().toISOString() })
    .eq("id", stageId);

  // 6. Record audit log
  await logAuditEvent({
    actor_id: actor.id,
    actor_email: actor.email,
    action: "groups_generated",
    entity_type: "stage",
    entity_id: stageId,
    tournament_id: tournamentId,
    metadata: {
      groups_count: distribution.length,
      teams_count: teamsToDistribute.length,
      seeding_method: targetStage.seeding_method,
    },
  });

  // 7. Revalidate
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tournament?.slug) {
    revalidateTag(`tournament_${tournament.slug}`);
    revalidatePath(`/tournaments/${tournament.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return { success: true, groupsCount: distribution.length, teamsCount: teamsToDistribute.length };
}

/**
 * Preview group draw distribution without committing any database changes.
 */
export async function previewGroupDraw(stageId: string, tournamentId: string) {
  return generateStageGroups(stageId, tournamentId, { previewOnly: true });
}

/**
 * Manually swap or move a team between groups
 */
export async function moveTeamBetweenGroups(params: {
  stageGroupTeamId?: string;
  teamId?: string;
  fromGroupId?: string;
  targetGroupId?: string;
  toGroupId?: string;
  tournamentId: string;
}) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const targetGroupId = params.targetGroupId || params.toGroupId;
  if (!targetGroupId) {
    throw new Error("Target group ID is required");
  }

  if (params.stageGroupTeamId) {
    const { error } = await supabase
      .from("stage_group_teams")
      .update({ stage_group_id: targetGroupId })
      .eq("id", params.stageGroupTeamId);

    if (error) {
      throw new Error(`Failed to move team: ${error.message}`);
    }
  } else if (params.teamId && params.fromGroupId) {
    const { error: delErr } = await supabase
      .from("stage_group_teams")
      .delete()
      .eq("stage_group_id", params.fromGroupId)
      .eq("team_id", params.teamId);

    if (delErr) {
      throw new Error(`Failed to remove team from group: ${delErr.message}`);
    }

    const { error: insErr } = await supabase
      .from("stage_group_teams")
      .insert({
        stage_group_id: targetGroupId,
        team_id: params.teamId,
        is_bye: false,
        is_qualified: null,
      });

    if (insErr) {
      throw new Error(`Failed to add team to new group: ${insErr.message}`);
    }
  }

  revalidateTag(`tournament_${params.tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${params.tournamentId}`);
  return { success: true };
}

/**
 * Mark team advancement (is_qualified = true/false) within a group
 */
export async function setTeamQualification(params: {
  stageGroupTeamId: string;
  isQualified: boolean | null;
  rank?: number | null;
  tournamentId: string;
}) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("stage_group_teams")
    .update({
      is_qualified: params.isQualified,
      qualification_rank: params.rank ?? null,
    })
    .eq("id", params.stageGroupTeamId);

  if (error) {
    throw new Error(`Failed to set team qualification: ${error.message}`);
  }

  revalidateTag(`tournament_${params.tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${params.tournamentId}`);
}

/**
 * Auto-qualify top N teams per group based on accumulated points/kills in the stage
 */
export async function autoQualifyStageTeams(stageId: string, tournamentId: string, topN: number) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // 1. Fetch all groups for this stage
  const { data: groups, error: grpErr } = await supabase
    .from("stage_groups")
    .select("id")
    .eq("stage_id", stageId);

  if (grpErr || !groups || groups.length === 0) {
    throw new Error("No groups found for this stage.");
  }

  for (const group of groups) {
    // Fetch group teams ordered by total_points DESC, total_kills DESC
    const { data: groupTeams, error: gtErr } = await supabase
      .from("stage_group_teams")
      .select("id, team_id, total_points, total_kills")
      .eq("stage_group_id", group.id)
      .order("total_points", { ascending: false })
      .order("total_kills", { ascending: false });

    if (gtErr || !groupTeams) continue;

    for (let i = 0; i < groupTeams.length; i++) {
      const isQualified = i < topN;
      await supabase
        .from("stage_group_teams")
        .update({
          is_qualified: isQualified,
          qualification_rank: i + 1,
        })
        .eq("id", groupTeams[i].id);
    }
  }

  revalidateTag(`tournament_${tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

/**
 * Auto-qualify top N teams for a SINGLE specific group based on accumulated points/kills
 */
export async function autoQualifySingleGroup(groupId: string, tournamentId: string, topN: number) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const { data: groupTeams, error: gtErr } = await supabase
    .from("stage_group_teams")
    .select("id, team_id, total_points, total_kills")
    .eq("stage_group_id", groupId)
    .order("total_points", { ascending: false })
    .order("total_kills", { ascending: false });

  if (gtErr || !groupTeams) {
    throw new Error("Failed to fetch teams for this group");
  }

  for (let i = 0; i < groupTeams.length; i++) {
    const isQualified = i < topN;
    await supabase
      .from("stage_group_teams")
      .update({
        is_qualified: isQualified,
        qualification_rank: i + 1,
      })
      .eq("id", groupTeams[i].id);
  }

  revalidateTag(`tournament_${tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  return { success: true };
}

/**
 * Create a new custom template from current tournament configuration
 */
export async function saveCurrentAsTemplate(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const tournamentId = formData.get("tournament_id") as string;
  const templateName = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim() || null;
  const icon = (formData.get("icon") as string)?.trim() || "🏆";

  if (!tournamentId || !templateName) {
    throw new Error("Tournament ID and Template Name are required.");
  }

  // Fetch tournament details
  const { data: tourney, error: tErr } = await supabase
    .from("tournaments")
    .select("*")
    .eq("id", tournamentId)
    .single();

  if (tErr || !tourney) {
    throw new Error("Tournament not found");
  }

  // Fetch stages for this tournament
  const { data: stages } = await supabase
    .from("tournament_stages")
    .select("stage_name, stage_type, teams_per_group, qualify_count, seeding_method")
    .eq("tournament_id", tournamentId)
    .order("stage_order", { ascending: true });

  const templateConfig = {
    format: tourney.format || "points",
    registration_type: tourney.registration_type || "finite",
    max_teams: tourney.max_teams,
    group_size: tourney.group_size || 16,
    is_multi_stage: tourney.is_multi_stage || false,
    is_multiple_days: tourney.is_multiple_days || false,
    entry_fee: tourney.entry_fee || 0,
    point_system: tourney.point_system,
    stages: (stages || []).map((s) => ({
      stage_name: s.stage_name,
      stage_type: s.stage_type,
      teams_per_group: s.teams_per_group,
      qualify_count: s.qualify_count,
      seeding_method: s.seeding_method,
    })),
  };

  const { error: insErr } = await supabase
    .from("tournament_templates")
    .insert({
      name: templateName,
      description,
      game: tourney.game,
      icon,
      is_builtin: false,
      org_id: tourney.org_id || null,
      config: templateConfig,
    });

  if (insErr) {
    console.error("Failed to save template:", insErr);
    throw new Error(`Failed to save template: ${insErr.message}`);
  }

  revalidateTag("tournament_templates");
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath(`/admin/tournaments/new`);
}

/**
 * Automatically define and create all stages for a tournament based on the number of confirmed teams.
 */
export async function autoDefineStagesAction(tournamentId: string) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // 1. Fetch tournament details
  const { data: tourney, error: tErr } = await supabase
    .from("tournaments")
    .select("id, slug, group_size, max_teams")
    .eq("id", tournamentId)
    .single();

  if (tErr || !tourney) {
    throw new Error("Tournament not found");
  }

  // 2. Count verified teams
  const { data: verifiedTeams, error: vErr } = await supabase
    .from("tournament_teams")
    .select("id")
    .eq("tournament_id", tournamentId)
    .eq("payment_status", "verified")
    .eq("is_disqualified", false);

  if (vErr) {
    throw new Error(`Failed to load teams: ${vErr.message}`);
  }

  const teamCount = verifiedTeams?.length || 0;
  if (teamCount === 0) {
    throw new Error("Cannot auto-define stages: No verified teams have registered yet.");
  }

  const groupSize = tourney.group_size || 16;
  const pipeline = autoGenerateStagePipeline(teamCount, groupSize);

  if (pipeline.length === 0) {
    throw new Error("No pipeline could be generated for the given team count.");
  }

  // 3. Clear existing stages and associated groups
  const { data: existingStages } = await supabase
    .from("tournament_stages")
    .select("id")
    .eq("tournament_id", tournamentId);

  if (existingStages && existingStages.length > 0) {
    const stageIds = existingStages.map((s) => s.id);
    const { data: groups } = await supabase
      .from("stage_groups")
      .select("id")
      .in("stage_id", stageIds);

    if (groups && groups.length > 0) {
      const groupIds = groups.map((g) => g.id);
      await supabase.from("stage_group_teams").delete().in("stage_group_id", groupIds);
      await supabase.from("stage_groups").delete().in("id", groupIds);
    }
    await supabase.from("tournament_stages").delete().eq("tournament_id", tournamentId);
  }

  // 4. Insert new stages
  const stageRows = pipeline.map((stage, idx) => ({
    tournament_id: tournamentId,
    stage_order: idx + 1,
    stage_name: stage.stage_name,
    stage_type: stage.stage_type,
    teams_per_group: stage.teams_per_group,
    qualify_count: stage.qualify_count,
    seeding_method: stage.seeding_method,
    points_carry_forward: false,
    status: "pending",
  }));

  const { error: insErr } = await supabase
    .from("tournament_stages")
    .insert(stageRows);

  if (insErr) {
    console.error("Failed to insert auto-defined stages:", insErr);
    throw new Error(`Failed to insert stages: ${insErr.message}`);
  }

  // 5. Ensure tournament is marked as is_multi_stage = true (if more than 1 stage)
  await supabase
    .from("tournaments")
    .update({ is_multi_stage: pipeline.length > 1 })
    .eq("id", tournamentId);

  revalidateTag(`tournament_${tournamentId}_stages`);
  if (tourney.slug) {
    revalidateTag(`tournament_${tourney.slug}`);
    revalidatePath(`/tournaments/${tourney.slug}`);
  }
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return { success: true, stagesCreated: pipeline.length, teamCount };
}

/**
 * Promote qualified teams from current stage into the next stage
 */
export async function promoteQualifiedTeamsToNextStage(
  currentStageId: string,
  tournamentId: string,
  options?: { random?: boolean; fillByes?: boolean; topNPerGroup?: number }
) {
  const admin = await requirePlatformAdmin();
  const supabase = createServiceClient();
  const actor = admin.user;

  // 1. Get current stage info including points_carry_forward
  const { data: currentStage, error: csErr } = await supabase
    .from("tournament_stages")
    .select("id, stage_order, stage_name, teams_per_group, qualify_count, seeding_method, points_carry_forward")
    .eq("id", currentStageId)
    .single();

  if (csErr || !currentStage) {
    throw new Error("Current stage not found");
  }

  // 2. Find next stage in sequence
  const { data: nextStage, error: nsErr } = await supabase
    .from("tournament_stages")
    .select("id, stage_order, stage_name, teams_per_group, qualify_count, seeding_method")
    .eq("tournament_id", tournamentId)
    .gt("stage_order", currentStage.stage_order)
    .order("stage_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (nsErr || !nextStage) {
    throw new Error("There is no subsequent stage defined to promote teams into.");
  }

  // 3. Find all groups in the current stage
  const { data: currentGroups } = await supabase
    .from("stage_groups")
    .select("id, group_name")
    .eq("stage_id", currentStageId)
    .order("group_order", { ascending: true });

  if (!currentGroups || currentGroups.length === 0) {
    throw new Error("No groups found in the current stage.");
  }

  const topN = options?.topNPerGroup || currentStage.qualify_count || 4;

  // 3b. For EACH group, pick top N teams based on accumulated match points/kills
  const promotedTeamIds: string[] = [];
  const carryForwardStats: Record<string, { total_points: number; total_kills: number; wwcd_count: number }> = {};

  for (const group of currentGroups) {
    // Ensure fresh scores
    await aggregateGroupScores(supabase, group.id);

    const { data: groupTeams } = await supabase
      .from("stage_group_teams")
      .select("id, team_id, total_points, total_kills, wwcd_count, is_qualified")
      .eq("stage_group_id", group.id)
      .order("total_points", { ascending: false })
      .order("total_kills", { ascending: false });

    if (!groupTeams || groupTeams.length === 0) continue;

    // Check if teams were already manually marked qualified
    const manuallyQualified = groupTeams.filter((t) => t.is_qualified === true);

    let qualifyingFromThisGroup: typeof groupTeams = [];
    if (manuallyQualified.length > 0) {
      qualifyingFromThisGroup = manuallyQualified;
    } else {
      // Auto-qualify top N from this group
      qualifyingFromThisGroup = groupTeams.slice(0, topN);
      for (let i = 0; i < groupTeams.length; i++) {
        const isQ = i < topN;
        await supabase
          .from("stage_group_teams")
          .update({
            is_qualified: isQ,
            qualification_rank: i + 1,
          })
          .eq("id", groupTeams[i].id);
      }
    }

    qualifyingFromThisGroup.forEach((t) => {
      if (!promotedTeamIds.includes(t.team_id)) {
        promotedTeamIds.push(t.team_id);
        carryForwardStats[t.team_id] = {
          total_points: t.total_points || 0,
          total_kills: t.total_kills || 0,
          wwcd_count: (t as any).wwcd_count || 0,
        };
      }
    });
  }

  if (promotedTeamIds.length === 0) {
    throw new Error(`No teams qualified from the groups in "${currentStage.stage_name}".`);
  }

  const qualifiedCount = promotedTeamIds.length;

  // 4. Calculate group distribution for the next stage
  const groupSize = nextStage.teams_per_group || 16;
  const numGroups = Math.max(1, Math.ceil(qualifiedCount / groupSize));

  // 5. Delete existing groups and assignments in next stage
  const { data: existingNextGroups } = await supabase
    .from("stage_groups")
    .select("id")
    .eq("stage_id", nextStage.id);

  if (existingNextGroups && existingNextGroups.length > 0) {
    const nextGroupIds = existingNextGroups.map((g) => g.id);
    await supabase
      .from("tournament_matches")
      .update({ stage_group_id: null })
      .in("stage_group_id", nextGroupIds);

    await supabase.from("stage_group_teams").delete().in("stage_group_id", nextGroupIds);
    const { error: grpDelErr } = await supabase.from("stage_groups").delete().in("id", nextGroupIds);
    if (grpDelErr) {
      console.error("Failed to delete existing next groups:", grpDelErr);
      throw new Error(`Failed to clean up groups in next stage: ${grpDelErr.message}`);
    }
  }

  // 6. Create new groups for next stage (e.g. Group A, Group B...)
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const newGroupRows = [];
  for (let i = 0; i < numGroups; i++) {
    const groupName = numGroups === 1 ? "Final Group" : `Group ${letters[i] || i + 1}`;
    newGroupRows.push({
      stage_id: nextStage.id,
      group_name: groupName,
      group_order: i + 1,
    });
  }

  const { data: insertedGroups, error: grpInsErr } = await supabase
    .from("stage_groups")
    .insert(newGroupRows)
    .select();

  if (grpInsErr || !insertedGroups || insertedGroups.length === 0) {
    throw new Error(`Failed to create groups for next stage: ${grpInsErr?.message}`);
  }

  // 7. Seed qualified teams across next stage groups (Snake draft or Random)
  let orderedTeamIds = [...promotedTeamIds];
  const isRandom = options?.random ?? (nextStage.seeding_method === "random");

  if (isRandom) {
    for (let i = orderedTeamIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [orderedTeamIds[i], orderedTeamIds[j]] = [orderedTeamIds[j], orderedTeamIds[i]];
    }
  }

  // Build assignments ensuring each group starts slots from 5
  const startingSlot = 5;
  const groupAssignedTeams: Record<number, { teamId: string; slot: number }[]> = {};
  for (let g = 0; g < numGroups; g++) {
    groupAssignedTeams[g] = [];
  }

  orderedTeamIds.forEach((teamId, idx) => {
    let groupIdx = 0;
    if (isRandom) {
      groupIdx = idx % numGroups;
    } else {
      const cycle = Math.floor(idx / numGroups);
      const rem = idx % numGroups;
      groupIdx = cycle % 2 === 0 ? rem : numGroups - 1 - rem;
    }

    const currentTeamsInGroup = groupAssignedTeams[groupIdx];
    const slotInGroup = startingSlot + currentTeamsInGroup.length;
    currentTeamsInGroup.push({ teamId, slot: slotInGroup });
  });

  const shouldCarryForward = Boolean(currentStage.points_carry_forward);
  const newAssignments: any[] = [];

  for (let g = 0; g < numGroups; g++) {
    const assignedGroup = insertedGroups[g];
    const teamsInThisGroup = groupAssignedTeams[g];

    for (const t of teamsInThisGroup) {
      const stats = carryForwardStats[t.teamId];
      newAssignments.push({
        stage_group_id: assignedGroup.id,
        team_id: t.teamId,
        seed: t.slot,
        is_bye: false,
        is_qualified: null,
        qualification_rank: null,
        total_points: shouldCarryForward && stats ? stats.total_points : 0,
        total_kills: shouldCarryForward && stats ? stats.total_kills : 0,
        wwcd_count: shouldCarryForward && stats ? stats.wwcd_count : 0,
        best_match_score: 0,
        matches_played: 0,
      });
      // NOTE: tournament_teams.room_slot is NOT overwritten here
    }
  }

  const { error: assignErr } = await supabase
    .from("stage_group_teams")
    .insert(newAssignments);

  if (assignErr) {
    throw new Error(`Failed to assign teams to next stage: ${assignErr.message}`);
  }

  // 8. Mark current stage as 'completed' and next stage as 'ongoing'
  // Using conditional update to protect against concurrent duplicate promotion attempts
  const { data: updatedCurrentStage, error: updateErr } = await supabase
    .from("tournament_stages")
    .update({ status: "completed", updated_at: new Date().toISOString() })
    .eq("id", currentStageId)
    .eq("status", "ongoing")
    .select("id");

  if (updateErr || !updatedCurrentStage || updatedCurrentStage.length === 0) {
    throw new Error("Promotion aborted: stage has already been completed or modified by another administrator.");
  }

  await supabase
    .from("tournament_stages")
    .update({ status: "ongoing", updated_at: new Date().toISOString() })
    .eq("id", nextStage.id);

  // 9. Record audit log
  await logAuditEvent({
    actor_id: actor.id,
    actor_email: actor.email,
    action: "teams_promoted",
    entity_type: "stage",
    entity_id: currentStageId,
    tournament_id: tournamentId,
    metadata: {
      from_stage_name: currentStage.stage_name,
      to_stage_id: nextStage.id,
      to_stage_name: nextStage.stage_name,
      promoted_count: qualifiedCount,
      points_carry_forward: shouldCarryForward,
    },
  });

  revalidateTag(`tournament_${tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return {
    success: true,
    promotedCount: qualifiedCount,
    nextStageName: nextStage.stage_name,
    groupsCreated: insertedGroups.length,
    carryForwardApplied: shouldCarryForward,
  };
}

/**
 * Preview which teams will advance from a stage without modifying any database records.
 */
export async function previewAdvancement(stageId: string, tournamentId: string) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const { data: currentStage } = await supabase
    .from("tournament_stages")
    .select("id, stage_name, stage_order, qualify_count, points_carry_forward")
    .eq("id", stageId)
    .single();

  if (!currentStage) {
    throw new Error("Stage not found");
  }

  const { data: nextStage } = await supabase
    .from("tournament_stages")
    .select("id, stage_name, teams_per_group, seeding_method")
    .eq("tournament_id", tournamentId)
    .gt("stage_order", currentStage.stage_order)
    .order("stage_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: groups } = await supabase
    .from("stage_groups")
    .select("id, group_name")
    .eq("stage_id", stageId)
    .order("group_order", { ascending: true });

  const qualifyCount = currentStage.qualify_count || 4;
  const groupsPreview = [];
  const teamsToPromote = [];

  for (const group of groups || []) {
    const { data: teams } = await supabase
      .from("stage_group_teams")
      .select(`
        id,
        team_id,
        stage_group_id,
        seed,
        is_bye,
        is_qualified,
        is_wildcard,
        qualification_rank,
        total_points,
        total_kills,
        wwcd_count,
        best_match_score,
        matches_played,
        tournament_teams!inner (
          team_name,
          logo_url,
          is_disqualified
        )
      `)
      .eq("stage_group_id", group.id)
      .eq("is_bye", false);

    const standings = (teams || []).map((row: any) => ({
      id: row.id,
      team_id: row.team_id,
      stage_group_id: row.stage_group_id,
      seed: row.seed,
      is_bye: row.is_bye,
      is_qualified: row.is_qualified,
      is_wildcard: row.is_wildcard,
      qualification_rank: row.qualification_rank,
      total_points: row.total_points || 0,
      total_kills: row.total_kills || 0,
      wwcd_count: row.wwcd_count || 0,
      best_match_score: row.best_match_score || 0,
      matches_played: row.matches_played || 0,
      is_disqualified: row.tournament_teams?.is_disqualified || false,
      team_name: row.tournament_teams?.team_name,
      logo_url: row.tournament_teams?.logo_url,
    }));

    const ranked = applyTieBreakers(standings);
    const cutoffTies = detectCutoffTies(ranked, qualifyCount);

    const qualifiedInGroup = ranked.slice(0, qualifyCount).filter((t) => !t.is_disqualified);

    for (const t of qualifiedInGroup) {
      teamsToPromote.push({
        team_id: t.team_id,
        team_name: t.team_name || "Unknown",
        origin_group_id: group.id,
        origin_group_name: group.group_name,
        rank: t.qualification_rank || 0,
        points: t.total_points,
        kills: t.total_kills,
        wwcd: t.wwcd_count,
        carry_forward_applied: Boolean(currentStage.points_carry_forward),
      });
    }

    groupsPreview.push({
      group_id: group.id,
      group_name: group.group_name,
      standings: ranked,
      cutoff_ties: cutoffTies,
      qualifying_count: qualifiedInGroup.length,
    });
  }

  const groupSize = nextStage?.teams_per_group || 16;
  const targetGroupsCount = Math.max(1, Math.ceil(teamsToPromote.length / groupSize));

  return {
    success: true,
    from_stage_id: currentStage.id,
    from_stage_name: currentStage.stage_name,
    to_stage_id: nextStage?.id || null,
    to_stage_name: nextStage?.stage_name || null,
    qualify_count: qualifyCount,
    points_carry_forward: Boolean(currentStage.points_carry_forward),
    groups: groupsPreview,
    teams_to_promote: teamsToPromote,
    total_teams: teamsToPromote.length,
    target_groups_count: targetGroupsCount,
    seeding_method: nextStage?.seeding_method || "random",
  };
}

/**
 * Fetch paginated audit logs for a tournament or specific entity
 */
export async function getAuditLogs(params: {
  tournamentId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  page?: number;
  pageSize?: number;
}) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  const page = params.page || 1;
  const pageSize = params.pageSize || 50;
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (params.tournamentId) {
    query = query.eq("tournament_id", params.tournamentId);
  }
  if (params.entityType) {
    query = query.eq("entity_type", params.entityType);
  }
  if (params.entityId) {
    query = query.eq("entity_id", params.entityId);
  }
  if (params.action) {
    query = query.eq("action", params.action);
  }

  const { data, count, error } = await query;

  if (error) {
    console.error("Failed to fetch audit logs:", error);
    throw new Error(`Failed to fetch audit logs: ${error.message}`);
  }

  return {
    logs: data || [],
    total: count || 0,
    page,
    pageSize,
  };
}

/**
 * Manually recalculate standings for a specific group (Admin utility)
 */
export async function recalculateStageGroupScores(stageGroupId: string, tournamentId: string) {
  const admin = await requirePlatformAdmin();
  const supabase = createServiceClient();

  const res = await aggregateGroupScores(supabase, stageGroupId);
  if (!res.success) {
    throw new Error(res.error || "Failed to recalculate group scores");
  }

  await logAuditEvent({
    actor_id: admin.user.id,
    actor_email: admin.user.email,
    action: "scores_aggregated",
    entity_type: "group",
    entity_id: stageGroupId,
    tournament_id: tournamentId,
    metadata: { updated_count: res.updatedCount },
  });

  revalidateTag(`tournament_${tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return { success: true, updatedCount: res.updatedCount };
}

/**
 * Formally resolve a Level 5 qualification cutoff tie.
 * Updates qualification status for the designated advancing team,
 * persists the decision method and rulebook justification, and writes an audit log.
 */
export async function resolveCutoffTieAction(params: {
  stageGroupId: string;
  tournamentId: string;
  advancingTeamId: string;
  eliminatedTeamIds: string[];
  method: "playoff_match" | "cutoff_expansion" | "rulebook_override";
  reason: string;
}) {
  const admin = await requirePlatformAdmin();
  const supabase = createServiceClient();

  const { stageGroupId, tournamentId, advancingTeamId, eliminatedTeamIds, method, reason } = params;

  if (!stageGroupId || !advancingTeamId || !reason) {
    throw new Error("Stage group ID, advancing team ID, and decision reason are required.");
  }

  // 1. Mark advancing team as qualified
  const { error: advErr } = await supabase
    .from("stage_group_teams")
    .update({
      is_qualified: true,
      updated_at: new Date().toISOString(),
    })
    .eq("stage_group_id", stageGroupId)
    .eq("team_id", advancingTeamId);

  if (advErr) {
    throw new Error(`Failed to update advancing team: ${advErr.message}`);
  }

  // 2. If eliminated team IDs provided, mark them not qualified
  if (eliminatedTeamIds && eliminatedTeamIds.length > 0) {
    await supabase
      .from("stage_group_teams")
      .update({
        is_qualified: false,
        updated_at: new Date().toISOString(),
      })
      .eq("stage_group_id", stageGroupId)
      .in("team_id", eliminatedTeamIds);
  }

  // 3. Write structured audit event
  await logAuditEvent({
    actor_id: admin.user.id,
    actor_email: admin.user.email,
    action: "cutoff_tie_resolved",
    entity_type: "stage_group",
    entity_id: stageGroupId,
    tournament_id: tournamentId,
    metadata: {
      advancing_team_id: advancingTeamId,
      eliminated_team_ids: eliminatedTeamIds,
      method,
      reason,
    },
  });

  revalidateTag(`tournament_${tournamentId}_stages`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return { success: true, advancingTeamId };
}



