import { SupabaseClient } from "@supabase/supabase-js";
import {
  TeamStanding,
  TiebreakerFlag,
  GroupStandings,
  QualificationResult,
  StageTransitionValidation,
  CarryForwardData,
} from "@/types/qualifier";
import { StageStatus } from "@/types";

/**
 * Compare two teams using the deterministic 5-level tiebreaker cascade.
 * Level 0: Disqualification status (DQ'd teams always last)
 * Level 1: Total Points (DESC)
 * Level 2: Total Kills (DESC)
 * Level 3: WWCD Count (Chicken Dinners / Booyahs) (DESC)
 * Level 4: Best Single Match Score (DESC)
 * Level 5: Unresolvable (returns 0)
 */
export function compareTeams(a: TeamStanding, b: TeamStanding): number {
  // Level 0: DQ status
  if (a.is_disqualified && !b.is_disqualified) return 1;
  if (!a.is_disqualified && b.is_disqualified) return -1;

  // Level 1: Total Points
  if (a.total_points !== b.total_points) return b.total_points - a.total_points;

  // Level 2: Total Kills
  if (a.total_kills !== b.total_kills) return b.total_kills - a.total_kills;

  // Level 3: WWCD Count
  if (a.wwcd_count !== b.wwcd_count) return b.wwcd_count - a.wwcd_count;

  // Level 4: Best Single Match Score
  if (a.best_match_score !== b.best_match_score) return b.best_match_score - a.best_match_score;

  // Level 5: Unresolvable tie
  return 0;
}

/**
 * Deterministically sorts an array of teams using the tie-breaking cascade.
 * Returns a new array with qualification_rank assigned.
 */
export function applyTieBreakers(teams: TeamStanding[]): TeamStanding[] {
  const sorted = [...teams].sort(compareTeams);
  return sorted.map((team, idx) => ({
    ...team,
    qualification_rank: idx + 1,
  }));
}

/**
 * Detects if there are unresolvable ties at or near the cutoff boundary.
 * Specifically checks if the team at `cutoff` rank is tied across all 5 levels
 * with the team at `cutoff + 1` rank.
 */
export function detectCutoffTies(
  rankedTeams: TeamStanding[],
  cutoff: number
): TiebreakerFlag[] {
  if (cutoff <= 0 || cutoff >= rankedTeams.length) {
    return [];
  }

  const flags: TiebreakerFlag[] = [];
  const cutoffTeam = rankedTeams[cutoff - 1]; // rank = cutoff
  const nextTeam = rankedTeams[cutoff];       // rank = cutoff + 1

  // Only consider non-disqualified teams for ties
  if (
    !cutoffTeam.is_disqualified &&
    !nextTeam.is_disqualified &&
    compareTeams(cutoffTeam, nextTeam) === 0
  ) {
    // Find all contiguous teams that have the exact same standing
    const tiedGroup = rankedTeams.filter(
      (t) => !t.is_disqualified && compareTeams(t, cutoffTeam) === 0
    );

    flags.push({
      rank: cutoff,
      tied_team_ids: tiedGroup.map((t) => t.team_id),
      reason: `Unresolvable tie between ${tiedGroup.length} teams at qualification cutoff rank ${cutoff} (Points: ${cutoffTeam.total_points}, Kills: ${cutoffTeam.total_kills}, WWCD: ${cutoffTeam.wwcd_count}, Best: ${cutoffTeam.best_match_score})`,
    });
  }

  return flags;
}

/**
 * Enforces valid stage status state machine transitions.
 * PENDING -> GROUP_DRAW -> ONGOING -> COMPLETED
 * COMPLETED -> ONGOING (Reopen - superadmin/authorized only)
 */
export function validateStageTransition(
  from: StageStatus,
  to: StageStatus
): StageTransitionValidation {
  if (from === to) {
    return { valid: true };
  }

  const allowedTransitions: Record<StageStatus, StageStatus[]> = {
    pending: ["group_draw"],
    group_draw: ["group_draw", "ongoing", "pending"],
    ongoing: ["completed"],
    completed: ["ongoing"], // Reopen
  };

  const allowed = allowedTransitions[from] || [];
  if (allowed.includes(to)) {
    return { valid: true };
  }

  return {
    valid: false,
    error: `Invalid stage transition from "${from}" to "${to}". Allowed transitions: ${allowed.join(", ") || "none"}.`,
  };
}

/**
 * Aggregates group scores idempotently by reading all completed match results
 * for the group and updating stage_group_teams records.
 */
export async function aggregateGroupScores(
  supabase: SupabaseClient,
  stageGroupId: string
): Promise<{ success: boolean; updatedCount: number; error?: string }> {
  try {
    // 1. Get all completed matches in this group
    const { data: matches, error: matchesErr } = await supabase
      .from("tournament_matches")
      .select("id")
      .eq("stage_group_id", stageGroupId)
      .eq("status", "completed");

    if (matchesErr) {
      return { success: false, updatedCount: 0, error: matchesErr.message };
    }

    const matchIds = (matches || []).map((m: { id: string }) => m.id);

    // 2. Get all teams assigned to this group
    const { data: sgtList, error: sgtErr } = await supabase
      .from("stage_group_teams")
      .select("id, team_id, is_bye")
      .eq("stage_group_id", stageGroupId);

    if (sgtErr) {
      return { success: false, updatedCount: 0, error: sgtErr.message };
    }

    if (!sgtList || sgtList.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    // 3. Fetch match results if there are completed matches
    let resultsByTeam: Record<string, { points: number; kills: number; placement: number }[]> = {};
    if (matchIds.length > 0) {
      const { data: results, error: resErr } = await supabase
        .from("match_results")
        .select("team_id, points, kills, placement")
        .in("match_id", matchIds);

      if (resErr) {
        return { success: false, updatedCount: 0, error: resErr.message };
      }

      for (const res of results || []) {
        if (!resultsByTeam[res.team_id]) {
          resultsByTeam[res.team_id] = [];
        }
        resultsByTeam[res.team_id].push(res);
      }
    }

    // 4. Calculate aggregates for each team and batch update
    let updatedCount = 0;
    for (const sgt of sgtList) {
      if (sgt.is_bye) continue;

      const teamResults = resultsByTeam[sgt.team_id] || [];
      const totalPoints = teamResults.reduce((acc, r) => acc + (r.points || 0), 0);
      const totalKills = teamResults.reduce((acc, r) => acc + (r.kills || 0), 0);
      const wwcdCount = teamResults.filter((r) => r.placement === 1).length;
      const bestMatchScore = teamResults.reduce((max, r) => Math.max(max, r.points || 0), 0);
      const matchesPlayed = teamResults.length;

      const { error: updateErr } = await supabase
        .from("stage_group_teams")
        .update({
          total_points: totalPoints,
          total_kills: totalKills,
          wwcd_count: wwcdCount,
          best_match_score: bestMatchScore,
          matches_played: matchesPlayed,
        })
        .eq("id", sgt.id);

      if (updateErr) {
        console.error(`Error updating team standing ${sgt.id}:`, updateErr);
      } else {
        updatedCount++;
      }
    }

    return { success: true, updatedCount };
  } catch (err: any) {
    return { success: false, updatedCount: 0, error: err.message || "Failed to aggregate scores" };
  }
}

/**
 * Runs full qualification determination for a single group.
 * Idempotently recalculates scores, applies tiebreakers, tags qualified/eliminated,
 * detects cutoff ties, and writes a qualification snapshot.
 */
export async function determineQualification(
  supabase: SupabaseClient,
  stageGroupId: string,
  qualifyCount: number,
  actorId?: string,
  determinationMethod: "auto" | "manual" = "auto"
): Promise<{ success: boolean; result?: QualificationResult; error?: string }> {
  try {
    // 1. Ensure latest scores are aggregated
    await aggregateGroupScores(supabase, stageGroupId);

    // 2. Fetch group and stage context
    const { data: group, error: groupErr } = await supabase
      .from("stage_groups")
      .select("id, stage_id, tournament_stages(tournament_id)")
      .eq("id", stageGroupId)
      .single();

    if (groupErr || !group) {
      return { success: false, error: groupErr?.message || "Group not found" };
    }

    const stageId = group.stage_id;
    const tournamentId = (group.tournament_stages as any)?.tournament_id;

    // 3. Fetch all teams in the group with disqualification status
    const { data: sgtTeams, error: sgtErr } = await supabase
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
      .eq("stage_group_id", stageGroupId)
      .eq("is_bye", false);

    if (sgtErr || !sgtTeams) {
      return { success: false, error: sgtErr?.message || "Failed to fetch group teams" };
    }

    const teamStandings: TeamStanding[] = sgtTeams.map((row: any) => ({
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

    // 4. Apply deterministic tie-breaking cascade
    const rankedStandings = applyTieBreakers(teamStandings);

    // 5. Detect cutoff ties
    const cutoffFlags = detectCutoffTies(rankedStandings, qualifyCount);

    // 6. Mark teams as qualified or eliminated based on rank
    const updatedStandings = rankedStandings.map((team) => {
      const isQualified =
        !team.is_disqualified && (team.qualification_rank || 999) <= qualifyCount;
      return {
        ...team,
        is_qualified: isQualified,
      };
    });

    // 7. Persist updated qualification status to stage_group_teams
    for (const team of updatedStandings) {
      await supabase
        .from("stage_group_teams")
        .update({
          is_qualified: team.is_qualified,
          qualification_rank: team.qualification_rank,
        })
        .eq("id", team.id);
    }

    // 8. Create qualification snapshot record
    const snapshotData = updatedStandings.map((t) => ({
      team_id: t.team_id,
      team_name: t.team_name,
      rank: t.qualification_rank,
      total_points: t.total_points,
      total_kills: t.total_kills,
      wwcd_count: t.wwcd_count,
      best_match_score: t.best_match_score,
      is_qualified: t.is_qualified,
      is_wildcard: t.is_wildcard,
      is_disqualified: t.is_disqualified,
    }));

    await supabase.from("qualification_snapshots").insert({
      stage_id: stageId,
      stage_group_id: stageGroupId,
      tournament_id: tournamentId,
      qualify_count: qualifyCount,
      snapshot_data: snapshotData,
      tiebreaker_flags: cutoffFlags,
      determined_by: actorId || null,
      determination_method: determinationMethod,
    });

    const result: QualificationResult = {
      stage_group_id: stageGroupId,
      qualify_count: qualifyCount,
      qualified_teams: updatedStandings.filter((t) => t.is_qualified),
      eliminated_teams: updatedStandings.filter((t) => !t.is_qualified),
      standings: updatedStandings,
      tiebreaker_flags: cutoffFlags,
      has_unresolvable_ties: cutoffFlags.length > 0,
    };

    return { success: true, result };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to determine qualification" };
  }
}

/**
 * Computes carry-forward payload for teams qualifying from a stage where
 * points_carry_forward is enabled.
 */
export function calculateCarryForwardPoints(
  stageGroupTeams: TeamStanding[],
  pointsCarryForward: boolean
): Record<string, CarryForwardData> {
  const result: Record<string, CarryForwardData> = {};

  if (!pointsCarryForward) {
    return result;
  }

  for (const team of stageGroupTeams) {
    if (team.is_qualified) {
      result[team.team_id] = {
        team_id: team.team_id,
        total_points: team.total_points,
        total_kills: team.total_kills,
        wwcd_count: team.wwcd_count,
      };
    }
  }

  return result;
}
