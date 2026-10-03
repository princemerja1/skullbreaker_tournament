import {
  WorkflowBlocker,
  NextActionInfo,
  StageOperationalProgress,
  QualifierCockpitState,
} from "@/types/cockpit";
import { StageStatus, TournamentStatus, StageType } from "@/types";
import { compareTeams, detectCutoffTies } from "./qualifier-engine";

export interface StageData {
  id: string;
  stage_order: number;
  stage_name: string;
  stage_type: StageType;
  status: StageStatus;
  teams_per_group: number;
  qualify_count: number | null;
  seeding_method?: string;
  points_carry_forward?: boolean;
  groups?: GroupData[];
}

export interface GroupData {
  id: string;
  group_name: string;
  group_order: number;
  teams?: GroupTeamData[];
}

export interface GroupTeamData {
  id: string;
  team_id: string;
  seed: number | null;
  total_points: number;
  total_kills: number;
  wwcd_count?: number;
  best_match_score?: number;
  is_qualified: boolean | null;
  is_disqualified?: boolean;
  team_name?: string;
}

export interface MatchData {
  id: string;
  stage_id: string | null;
  stage_group_id: string | null;
  round_name: string;
  map_name?: string;
  status: "pending" | "active" | "completed";
  room_id?: string | null;
  room_pass?: string | null;
  has_scores?: boolean;
  is_verified?: boolean;
}

export interface ResolverInput {
  tournament: {
    id: string;
    name: string;
    status: TournamentStatus;
    verified_teams_count: number;
  };
  stages: StageData[];
  matches: MatchData[];
  selectedStageId?: string;
}

/**
 * Pure, deterministic Cockpit State & Exception Resolver.
 * Computes authoritative progress metrics, detected exceptions/blockers,
 * and the single highest-priority Next Action for tournament admins.
 */
export function resolveCockpitState(input: ResolverInput): QualifierCockpitState {
  const { tournament, stages = [], matches = [] } = input;
  const sortedStages = [...stages].sort((a, b) => a.stage_order - b.stage_order);

  // 1. Determine active stage (or user-selected stage if specified)
  let activeStage = sortedStages.find((s) => s.id === input.selectedStageId);
  if (!activeStage) {
    activeStage =
      sortedStages.find((s) => s.status === "ongoing" || s.status === "group_draw") ||
      sortedStages.find((s) => s.status === "pending") ||
      sortedStages[sortedStages.length - 1] || {
        id: "",
        stage_order: 1,
        stage_name: "No Stages",
        stage_type: "qualifier",
        status: "pending",
        teams_per_group: 16,
        qualify_count: null,
      };
  }

  const blockers: WorkflowBlocker[] = [];
  const warnings: WorkflowBlocker[] = [];
  const infoAlerts: WorkflowBlocker[] = [];

  // 2. Compute Operational Progress for each stage
  const stagesProgress: StageOperationalProgress[] = sortedStages.map((stg, idx) => {
    const isUpstreamCompleted = idx === 0 || sortedStages[idx - 1].status === "completed";
    const isFinalStage = idx === sortedStages.length - 1;
    const stageGroups = stg.groups || [];
    const stageMatches = matches.filter((m) => m.stage_id === stg.id);

    let stageTeamsCount = 0;
    let qualifiedTeamsCount = 0;
    let hasCutoffTies = false;

    for (const grp of stageGroups) {
      const gTeams = grp.teams || [];
      stageTeamsCount += gTeams.length;

      // Check cutoff ties if qualify_count is configured
      if (stg.qualify_count && gTeams.length > 0) {
        // Map to format required by detectCutoffTies
        const standings = gTeams.map((t) => ({
          id: t.id,
          team_id: t.team_id,
          stage_group_id: grp.id,
          seed: t.seed,
          is_bye: false,
          is_qualified: t.is_qualified,
          is_wildcard: false,
          qualification_rank: null,
          total_points: t.total_points || 0,
          total_kills: t.total_kills || 0,
          wwcd_count: t.wwcd_count || 0,
          best_match_score: t.best_match_score || 0,
          matches_played: 0,
          is_disqualified: !!t.is_disqualified,
          team_name: t.team_name,
        }));

        standings.sort(compareTeams);
        const ties = detectCutoffTies(standings, stg.qualify_count);
        if (ties.length > 0) {
          hasCutoffTies = true;
          if (stg.id === activeStage.id) {
            blockers.push({
              id: `tie-${grp.id}`,
              severity: "BLOCKER",
              type: "CUTOFF_TIE",
              title: `Cutoff Tie in ${grp.group_name}`,
              description: `Teams are tied across all tiebreakers at qualification cutoff rank ${stg.qualify_count}. Advancement is blocked until resolved.`,
              entityId: grp.id,
              entityType: "group",
              actionLabel: "Resolve Tie",
              actionTarget: "tiebreak",
            });
          }
        }
      }

      for (const t of gTeams) {
        if (t.is_qualified) qualifiedTeamsCount++;
      }
    }

    const totalMatches = stageMatches.length;
    const completedMatches = stageMatches.filter((m) => m.status === "completed").length;
    const verifiedMatches = stageMatches.filter((m) => m.is_verified).length;

    const isReadyForAdvancement =
      stg.status === "ongoing" &&
      stageGroups.length > 0 &&
      totalMatches > 0 &&
      completedMatches === totalMatches &&
      !hasCutoffTies;

    return {
      stageId: stg.id,
      stageName: stg.stage_name,
      stageOrder: stg.stage_order,
      stageType: stg.stage_type,
      status: stg.status,
      totalTeams: stageTeamsCount,
      totalGroups: stageGroups.length,
      qualifyCount: stg.qualify_count ?? null,
      totalMatches,
      completedMatches,
      verifiedMatches,
      hasCutoffTies,
      qualifiedTeamsCount,
      isReadyForAdvancement,
      isUpstreamCompleted,
      isFinalStage,
    };
  });

  // 3. Scan Active Stage for Blockers & Exceptions
  const activeProgress = stagesProgress.find((p) => p.stageId === activeStage.id);
  const activeMatches = matches.filter((m) => m.stage_id === activeStage.id);
  const activeGroups = activeStage.groups || [];

  if (activeProgress) {
    // Check 1: Missing groups
    if (activeStage.status !== "completed" && activeGroups.length === 0) {
      if (activeStage.stage_order > 1 && !activeProgress.isUpstreamCompleted) {
        warnings.push({
          id: `upstream-pending-${activeStage.id}`,
          severity: "WARNING",
          type: "UPSTREAM_PENDING",
          title: "Waiting on Previous Stage",
          description: `Stage ${activeStage.stage_order} cannot begin until Stage ${activeStage.stage_order - 1} completes.`,
          entityId: activeStage.id,
          entityType: "stage",
          actionLabel: "View Stage",
          actionTarget: "stage_switch",
        });
      } else {
        blockers.push({
          id: `no-groups-${activeStage.id}`,
          severity: "BLOCKER",
          type: "NO_GROUPS",
          title: "Groups Not Drawn",
          description: `Stage "${activeStage.stage_name}" has no groups drawn yet. Teams must be distributed into groups before matches can be scheduled.`,
          entityId: activeStage.id,
          entityType: "stage",
          actionLabel: "Draw Groups",
          actionTarget: "draw",
        });
      }
    }

    // Check 2: Groups exist but 0 matches scheduled
    if (activeGroups.length > 0 && activeMatches.length === 0 && activeStage.status !== "completed") {
      blockers.push({
        id: `no-matches-${activeStage.id}`,
        severity: "BLOCKER",
        type: "NO_MATCHES",
        title: "No Matches Scheduled",
        description: `Groups are drawn, but no matches have been generated for Stage "${activeStage.stage_name}".`,
        entityId: activeStage.id,
        entityType: "stage",
        actionLabel: "Generate Matches",
        actionTarget: "matches",
      });
    }

    // Check 3: Matches pending or unentered scores
    const incompleteMatches = activeMatches.filter((m) => m.status !== "completed");
    if (incompleteMatches.length > 0 && activeStage.status === "ongoing") {
      const affected = incompleteMatches.map((m) => ({
        type: "match" as const,
        name: m.round_name,
        id: m.id,
      }));

      warnings.push({
        id: `missing-scores-${activeStage.id}`,
        severity: "WARNING",
        type: "MISSING_SCORES",
        title: `${incompleteMatches.length} Match Results Incomplete`,
        description: `${incompleteMatches.length} of ${activeMatches.length} matches in this stage are still pending results.`,
        entityId: activeStage.id,
        entityType: "stage",
        actionLabel: "Enter Scores",
        actionTarget: "scorekeeper",
      });
    }

    // Check 4: Unverified scores
    const unverifiedMatches = activeMatches.filter((m) => m.status === "completed" && !m.is_verified);
    if (unverifiedMatches.length > 0) {
      warnings.push({
        id: `unverified-scores-${activeStage.id}`,
        severity: "WARNING",
        type: "UNVERIFIED_SCORES",
        title: `${unverifiedMatches.length} Match Scores Pending Verification`,
        description: `Scores have been submitted for ${unverifiedMatches.length} matches but have not yet been marked verified.`,
        entityId: activeStage.id,
        entityType: "stage",
        actionLabel: "Verify Scores",
        actionTarget: "scorekeeper",
      });
    }

    // Check 5: Disqualified teams present
    let dqCount = 0;
    for (const g of activeGroups) {
      for (const t of g.teams || []) {
        if (t.is_disqualified) dqCount++;
      }
    }
    if (dqCount > 0) {
      infoAlerts.push({
        id: `dq-teams-${activeStage.id}`,
        severity: "INFO",
        type: "DISQUALIFIED_TEAM",
        title: `${dqCount} Disqualified Team${dqCount > 1 ? "s" : ""}`,
        description: `${dqCount} team(s) in this stage are marked disqualified and will not qualify.`,
        entityId: activeStage.id,
        entityType: "stage",
        actionLabel: "Review Teams",
        actionTarget: "roster",
      });
    }
  }

  // 4. Compute Dynamic Authoritative Next Action
  let nextAction: NextActionInfo;

  // Case 0: Tournament registration phase
  if (tournament.status === "registration" && tournament.verified_teams_count === 0) {
    nextAction = {
      type: "LOCK_ROSTER",
      title: "Collect & Verify Registrations",
      description: "Teams are currently registering. Approve payments and lock rosters before group draw.",
      reason: "No verified teams are ready for stage assignment.",
      urgency: "neutral",
      actionTarget: "teams",
      buttonText: "Verify Team Registrations",
    };
  }
  // Case 1: Active stage has unresolvable cutoff tie (Urgent Blocker!)
  else if (activeProgress?.hasCutoffTies) {
    nextAction = {
      type: "RESOLVE_TIE",
      title: "Resolve Qualification Cutoff Tie",
      description: "Two or more teams are identically tied at the cutoff boundary. Advancement is blocked until a tiebreaker decision is made.",
      reason: "Tiebreaker cascade reached Level 5 across total points, kills, WWCDs, and best match.",
      urgency: "critical",
      actionTarget: "tiebreak",
      buttonText: "Resolve Cutoff Tie",
    };
  }
  // Case 2: Active stage has no groups drawn
  else if (activeGroups.length === 0 && activeStage.status !== "completed") {
    if (activeStage.stage_order > 1 && !activeProgress?.isUpstreamCompleted) {
      nextAction = {
        type: "STANDBY",
        title: `Waiting on Stage ${activeStage.stage_order - 1}`,
        description: `Complete matches and promote teams from ${sortedStages[activeStage.stage_order - 2]?.stage_name || "the previous stage"} before drawing Stage ${activeStage.stage_order}.`,
        reason: "Previous stage matches are still in progress.",
        urgency: "neutral",
        actionTarget: "stage_switch",
        buttonText: `Switch to Stage ${activeStage.stage_order - 1}`,
      };
    } else {
      nextAction = {
        type: "REVIEW_DRAW",
        title: `Draw Groups for "${activeStage.stage_name}"`,
        description: "Teams are ready to be distributed into balanced groups.",
        reason: `Stage ${activeStage.stage_order} requires group rosters to schedule matches.`,
        urgency: "primary",
        actionTarget: "draw",
        buttonText: "Prepare Group Draw",
      };
    }
  }
  // Case 3: Groups exist, but no matches scheduled
  else if (activeGroups.length > 0 && activeMatches.length === 0 && activeStage.status !== "completed") {
    nextAction = {
      type: "GENERATE_MATCHES",
      title: "Schedule Stage Matches",
      description: `Generate the match schedule for all ${activeGroups.length} groups in "${activeStage.stage_name}".`,
      reason: "Groups are locked, but no lobbies have been created.",
      urgency: "primary",
      actionTarget: "matches",
      buttonText: "Batch Schedule Matches",
    };
  }
  // Case 4: Matches scheduled, waiting for room credentials
  else if (
    activeMatches.some((m) => m.status === "pending" && (!m.room_id || !m.room_pass)) &&
    activeStage.status !== "completed"
  ) {
    const uncredentialedCount = activeMatches.filter((m) => !m.room_id).length;
    nextAction = {
      type: "DISPATCH_CREDENTIALS",
      title: "Set Room Credentials",
      description: `${uncredentialedCount} upcoming match lobbies need Room ID and Passwords set before start.`,
      reason: "Captains require credentials to join in-game lobbies.",
      urgency: "warning",
      actionTarget: "matches",
      buttonText: "Configure Room Credentials",
    };
  }
  // Case 5: Matches are live or pending results
  else if (activeMatches.some((m) => m.status !== "completed") && activeStage.status !== "completed") {
    const pendingCount = activeMatches.filter((m) => m.status !== "completed").length;
    nextAction = {
      type: "ENTER_RESULTS",
      title: "Enter Match Scores",
      description: `${pendingCount} match(es) in "${activeStage.stage_name}" are awaiting score entry.`,
      reason: "Standings cannot be finalized until all match results are recorded.",
      urgency: "primary",
      actionTarget: "scorekeeper",
      buttonText: "Open Scorekeeper Console",
    };
  }
  // Case 6: All matches completed, scores unverified
  else if (
    activeMatches.length > 0 &&
    activeMatches.some((m) => m.status === "completed" && !m.is_verified) &&
    activeStage.status !== "completed"
  ) {
    const unverifiedCount = activeMatches.filter((m) => !m.is_verified).length;
    nextAction = {
      type: "VERIFY_RESULTS",
      title: `Verify ${unverifiedCount} Match Results`,
      description: "Review match scores and audit for duplicate placements or kill anomalies before advancement.",
      reason: "Results have been submitted but are not yet formally verified by an admin.",
      urgency: "warning",
      actionTarget: "scorekeeper",
      buttonText: "Review & Verify Scores",
    };
  }
  // Case 7: All matches complete, zero cutoff ties, ready for advancement / completion!
  else if (activeProgress?.isReadyForAdvancement) {
    if (activeProgress.isFinalStage) {
      nextAction = {
        type: "FINALIZE_QUALIFICATION",
        title: "Finalize Tournament Standings & Podium",
        description: `All matches in "${activeStage.stage_name}" are complete! Freeze final standings and publish the podium.`,
        reason: "Final stage has concluded cleanly with zero unresolved ties.",
        urgency: "primary",
        actionTarget: "advancement",
        buttonText: "Finalize Tournament Podium",
      };
    } else {
      const nextStageObj = sortedStages[activeStage.stage_order];
      const nextStageName = nextStageObj?.stage_name || `Stage ${activeStage.stage_order + 1}`;
      nextAction = {
        type: "REVIEW_ADVANCEMENT",
        title: `Advance Teams to ${nextStageName}`,
        description: `All ${activeMatches.length} matches complete. Standings audited cleanly. Ready to promote qualifying teams.`,
        reason: "All group matches concluded with verified results and clean cutoff boundaries.",
        urgency: "primary",
        actionTarget: "advancement",
        buttonText: `Preview Advancement to ${nextStageName}`,
      };
    }
  }
  // Case 8: Stage is already completed
  else if (activeStage.status === "completed") {
    if (activeProgress?.isFinalStage) {
      nextAction = {
        type: "STANDBY",
        title: "Tournament Finalized",
        description: "All stages have completed and qualification snapshots are sealed.",
        reason: "Tournament operations concluded.",
        urgency: "neutral",
        actionTarget: "standings",
        buttonText: "View Final Standings",
      };
    } else {
      const nextStageObj = sortedStages[activeStage.stage_order];
      nextAction = {
        type: "CONFIGURE_NEXT_STAGE",
        title: `Proceed to ${nextStageObj?.stage_name || "Next Stage"}`,
        description: `Stage "${activeStage.stage_name}" is complete. Continue operations in the next stage.`,
        reason: "Advancement has already been committed.",
        urgency: "primary",
        actionTarget: "stage_switch",
        buttonText: `Switch to ${nextStageObj?.stage_name || "Next Stage"}`,
      };
    }
  }
  // Fallback
  else {
    nextAction = {
      type: "STANDBY",
      title: "Stage In Progress",
      description: "Monitoring live stage operations and leaderboard standings.",
      reason: "Operations progressing normally.",
      urgency: "neutral",
      actionTarget: "standings",
      buttonText: "View Standings",
    };
  }

  const completedCount = stagesProgress.filter((s) => s.status === "completed").length;

  return {
    tournamentId: tournament.id,
    tournamentName: tournament.name,
    tournamentStatus: tournament.status,
    activeStageId: activeStage.id,
    activeStageOrder: activeStage.stage_order,
    activeStageName: activeStage.stage_name,
    activeStageStatus: activeStage.status,
    stagesProgress,
    nextAction,
    blockers,
    warnings,
    infoAlerts,
    stats: {
      totalStages: sortedStages.length,
      completedStages: completedCount,
      activeStageIndex: sortedStages.findIndex((s) => s.id === activeStage.id),
      totalVerifiedTeams: tournament.verified_teams_count,
      pendingExceptionsCount: blockers.length + warnings.length,
    },
  };
}
