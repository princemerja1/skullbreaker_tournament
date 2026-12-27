import { getPlacementPoints, normalizeRoundName } from "@/lib/utils";

export interface StandingsTeamInput {
  id: string;
  team_name: string;
  logo_url?: string | null;
  registration_id?: string;
  captain_name?: string;
  room_slot?: number | null;
  is_disqualified?: boolean;
  disqualification_reason?: string | null;
  [key: string]: any;
}

export interface StandingsMatchInput {
  id: string;
  round_name: string;
  map_name?: string;
  status?: string;
  match_day?: number;
  stage_id?: string | null;
  stage_group_id?: string | null;
  [key: string]: any;
}

export interface StandingsMatchResultInput {
  match_id: string;
  team_id: string;
  kills: number;
  placement: number;
  points: number;
  penalty_points?: number;
  penalty_reason?: string | null;
  is_winner?: boolean;
  [key: string]: any;
}

export interface StandingsPlayerInput {
  id: string;
  ign?: string;
  player_name?: string;
  team_id?: string;
  tournament_team_id?: string;
  is_disqualified?: boolean;
  [key: string]: any;
}

export interface StandingsPlayerResultInput {
  match_id?: string;
  player_id: string;
  team_id?: string;
  kills: number;
}

export function filterMatchesByRound<T extends StandingsMatchInput>(
  matches: T[],
  round = "Overall"
): T[] {
  const normRound = normalizeRoundName(round);
  if (!normRound || normRound === "Overall") {
    return matches;
  }
  if (normRound.startsWith("Overall - Day ")) {
    const targetDay = parseInt(normRound.replace("Overall - Day ", ""), 10);
    return matches.filter((m) => (m.match_day || 1) === targetDay);
  }
  return matches.filter((m) => normalizeRoundName(m.round_name) === normRound);
}

/**
 * Resolves final-stage scoping for multi-stage overall champion / winners computation.
 * When a tournament has multiple stages and the final stage has recorded match results,
 * champions are determined from the final stage (with optional carry-forward baselines)
 * instead of summing early qualifier rounds with finals.
 */
export function resolveFinalStageScope(params: {
  stages?: any[];
  matches: StandingsMatchInput[];
  matchResults: StandingsMatchResultInput[];
}): {
  scoped: boolean;
  finalStage: any | null;
  eligibleTeamIds: Set<string> | null;
  stageMatches: StandingsMatchInput[];
  carryForwardByTeam: Map<string, { points: number; kills: number; wwcd: number }>;
} {
  const { stages = [], matches, matchResults } = params;
  const carryForwardByTeam = new Map<string, { points: number; kills: number; wwcd: number }>();

  if (!stages || stages.length <= 1) {
    return {
      scoped: false,
      finalStage: null,
      eligibleTeamIds: null,
      stageMatches: matches,
      carryForwardByTeam,
    };
  }

  const sortedStages = [...stages].sort(
    (a, b) => (a.stage_order ?? 0) - (b.stage_order ?? 0)
  );
  const finalStage =
    [...sortedStages].reverse().find((s) => s.stage_type === "final") ||
    sortedStages[sortedStages.length - 1];

  if (!finalStage) {
    return {
      scoped: false,
      finalStage: null,
      eligibleTeamIds: null,
      stageMatches: matches,
      carryForwardByTeam,
    };
  }

  const finalStageMatches = matches.filter((m) => m.stage_id === finalStage.id);
  const finalMatchIdSet = new Set(finalStageMatches.map((m) => m.id));
  const hasFinalResults = matchResults.some((mr) => finalMatchIdSet.has(mr.match_id));

  if (!hasFinalResults) {
    return {
      scoped: false,
      finalStage,
      eligibleTeamIds: null,
      stageMatches: matches,
      carryForwardByTeam,
    };
  }

  const teamIds: string[] = [];
  const groups = finalStage.stage_groups || finalStage.groups || [];
  for (const grp of groups) {
    const gTeams = grp.stage_group_teams || grp.teams || [];
    for (const gt of gTeams) {
      if (gt.team_id && !gt.is_bye) {
        teamIds.push(gt.team_id);
      }
    }
  }

  // If points_carry_forward is true on the final stage, compute baseline from stage_group_teams minus final-stage match results if needed,
  // or sum upstream stage match results when points_carry_forward is enabled.
  if (finalStage.points_carry_forward) {
    const upstreamMatches = matches.filter(
      (m) => m.stage_id && m.stage_id !== finalStage.id
    );
    const upstreamIds = new Set(upstreamMatches.map((m) => m.id));
    for (const mr of matchResults) {
      if (!upstreamIds.has(mr.match_id)) continue;
      const prev = carryForwardByTeam.get(mr.team_id) || { points: 0, kills: 0, wwcd: 0 };
      prev.points += mr.points || 0;
      prev.kills += mr.kills || 0;
      if (mr.placement === 1) prev.wwcd += 1;
      carryForwardByTeam.set(mr.team_id, prev);
    }
  }

  return {
    scoped: true,
    finalStage,
    eligibleTeamIds: teamIds.length > 0 ? new Set(teamIds) : null,
    stageMatches: finalStageMatches,
    carryForwardByTeam,
  };
}

export function computeTeamStandings(params: {
  teams: StandingsTeamInput[];
  matches: StandingsMatchInput[];
  matchResults: StandingsMatchResultInput[];
  pointSystem?: any;
  round?: string;
  stages?: any[];
  excludeDisqualified?: boolean;
  preferFinalStageForOverall?: boolean;
  requireMatchesPlayedForSingleRound?: boolean;
}) {
  const {
    teams = [],
    matches = [],
    matchResults = [],
    pointSystem,
    round = "Overall",
    stages = [],
    excludeDisqualified = false,
    preferFinalStageForOverall = false,
    requireMatchesPlayedForSingleRound = false,
  } = params;

  const normRound = normalizeRoundName(round) || "Overall";
  const isOverall = normRound === "Overall";

  const finalScope =
    preferFinalStageForOverall && isOverall
      ? resolveFinalStageScope({ stages, matches, matchResults })
      : {
          scoped: false,
          finalStage: null,
          eligibleTeamIds: null,
          stageMatches: matches,
          carryForwardByTeam: new Map<string, { points: number; kills: number; wwcd: number }>(),
        };

  const candidateMatches = finalScope.scoped ? finalScope.stageMatches : matches;
  const filteredMatches = filterMatchesByRound(candidateMatches, normRound);
  const filteredMatchIds = new Set(filteredMatches.map((m) => m.id));
  const matchById = new Map(filteredMatches.map((m) => [m.id, m]));

  const teamStats = new Map<string, any>();
  for (const team of teams) {
    if (excludeDisqualified && team.is_disqualified) continue;
    if (finalScope.eligibleTeamIds && !finalScope.eligibleTeamIds.has(team.id)) continue;

    const carry = finalScope.carryForwardByTeam.get(team.id);
    teamStats.set(team.id, {
      ...team,
      total_kills: carry?.kills || 0,
      total_points: carry?.points || 0,
      total_pos_pts: 0,
      total_placement_points: 0,
      total_placement: 0,
      total_penalties: 0,
      wwcd: carry?.wwcd || 0,
      matches_played: 0,
      round_results: {} as Record<
        string,
        {
          placement: number;
          kills: number;
          points: number;
          penalty_points?: number;
          penalty_reason?: string | null;
        }
      >,
    });
  }

  for (const result of matchResults) {
    if (!filteredMatchIds.has(result.match_id)) continue;
    const team = teamStats.get(result.team_id);
    if (!team) continue;

    const match = matchById.get(result.match_id);
    const posPts = getPlacementPoints(result.placement || 0, pointSystem);

    team.total_kills += result.kills || 0;
    team.total_points += result.points || 0;
    team.total_pos_pts += posPts;
    team.total_placement_points += posPts;
    team.total_placement += result.placement || 0;
    team.total_penalties += result.penalty_points || 0;
    if (result.placement === 1) {
      team.wwcd += 1;
    }
    team.matches_played += 1;

    if (match) {
      team.round_results[match.round_name] = {
        placement: result.placement,
        kills: result.kills,
        points: result.points,
        penalty_points: result.penalty_points || 0,
        penalty_reason: result.penalty_reason || null,
      };
    }
  }

  let list = Array.from(teamStats.values());
  if (requireMatchesPlayedForSingleRound && !normRound.startsWith("Overall")) {
    list = list.filter((t) => t.matches_played > 0);
  }

  list.sort((a, b) => {
    if (a.is_disqualified && !b.is_disqualified) return 1;
    if (!a.is_disqualified && b.is_disqualified) return -1;
    if (b.total_points !== a.total_points) return b.total_points - a.total_points;
    if (b.total_pos_pts !== a.total_pos_pts) return b.total_pos_pts - a.total_pos_pts;
    if (b.total_kills !== a.total_kills) return b.total_kills - a.total_kills;
    if (b.wwcd !== a.wwcd) return b.wwcd - a.wwcd;
    return (a.team_name || "").localeCompare(b.team_name || "");
  });

  return list;
}

export function computeMvpStandings(params: {
  players: StandingsPlayerInput[];
  teams: StandingsTeamInput[];
  matches?: StandingsMatchInput[];
  playerResults: StandingsPlayerResultInput[];
  teamPointsByTeamId?: Map<string, number>;
  round?: string;
  excludeDisqualified?: boolean;
}) {
  const {
    players = [],
    teams = [],
    matches,
    playerResults = [],
    teamPointsByTeamId,
    round = "Overall",
    excludeDisqualified = true,
  } = params;

  const teamById = new Map(teams.map((t) => [t.id, t]));
  const filteredMatchIds =
    matches && matches.length > 0
      ? new Set(filterMatchesByRound(matches, round).map((m) => m.id))
      : null;

  const playerStats = new Map<string, any>();
  for (const player of players) {
    const teamId = player.team_id || player.tournament_team_id || "";
    const team = teamById.get(teamId);
    const isDq = Boolean(player.is_disqualified || team?.is_disqualified);
    if (excludeDisqualified && isDq) continue;

    const displayName = player.ign || player.player_name || "Unknown";
    playerStats.set(player.id, {
      ...player,
      ign: displayName,
      player_name: player.player_name || displayName,
      team_id: teamId,
      team_name: team?.team_name || "Unknown",
      logo_url: team?.logo_url || null,
      team_logo: team?.logo_url || null,
      is_disqualified: isDq,
      total_kills: 0,
      matches_played: 0,
      team_points: teamPointsByTeamId?.get(teamId) ?? 0,
    });
  }

  for (const result of playerResults) {
    if (filteredMatchIds && result.match_id && !filteredMatchIds.has(result.match_id)) {
      continue;
    }
    const p = playerStats.get(result.player_id);
    if (!p) continue;
    p.total_kills += result.kills || 0;
    p.matches_played += 1;
  }

  return Array.from(playerStats.values())
    .filter((p) => p.total_kills > 0)
    .sort((a, b) => {
      if (b.total_kills !== a.total_kills) return b.total_kills - a.total_kills;
      if (b.team_points !== a.team_points) return b.team_points - a.team_points;
      if (a.matches_played !== b.matches_played) return a.matches_played - b.matches_played;
      return (a.ign || "").localeCompare(b.ign || "");
    });
}

export function resolveMatchWinner(
  matchId: string,
  matchResults: StandingsMatchResultInput[],
  teams: StandingsTeamInput[]
): StandingsTeamInput | null {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const eligibleResults = matchResults.filter((mr) => {
    if (mr.match_id !== matchId) return false;
    const team = teamById.get(mr.team_id);
    if (team?.is_disqualified) return false;
    return (mr.points || 0) > 0 || (mr.kills || 0) > 0 || (mr.placement || 0) > 0 || Boolean(mr.is_winner);
  });

  if (eligibleResults.length === 0) return null;

  const sorted = [...eligibleResults].sort((a, b) => {
    if (a.is_winner && !b.is_winner) return -1;
    if (!a.is_winner && b.is_winner) return 1;
    const ptsDiff = (b.points || 0) - (a.points || 0);
    if (ptsDiff !== 0) return ptsDiff;
    const placeA = a.placement && a.placement > 0 ? a.placement : 999;
    const placeB = b.placement && b.placement > 0 ? b.placement : 999;
    if (placeA !== placeB) return placeA - placeB;
    return (b.kills || 0) - (a.kills || 0);
  });

  const top = sorted[0];
  if (!top) return null;
  return (
    teamById.get(top.team_id) || {
      id: top.team_id,
      team_name: (top as any).team_name || "Winner",
      logo_url: (top as any).logo_url || null,
    }
  );
}
