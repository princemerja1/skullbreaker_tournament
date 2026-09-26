import type {
  TemplateConfig,
  TemplateStageConfig,
  TournamentTemplate,
} from "@/types";

// =============================================================================
// Built-in Template Definitions (mirror what's seeded in the DB)
// These are used as fallback if DB templates aren't loaded yet
// =============================================================================

export const BUILTIN_TEMPLATES: Omit<TournamentTemplate, "id" | "created_at" | "updated_at" | "created_by" | "org_id">[] = [
  {
    name: "Quick Match (16 Teams)",
    description: "Standard 16-team single-lobby tournament. Perfect for daily scrims and small community events.",
    game: null,
    icon: "⚡",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "finite",
      max_teams: 16,
      group_size: 16,
      is_multi_stage: false,
      is_multiple_days: false,
      entry_fee: 30,
      stages: [],
    },
  },
  {
    name: "Quick Match (12 Teams)",
    description: "Standard 12-team lobby for Free Fire. Single round with points format.",
    game: "Free Fire",
    icon: "🔥",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "finite",
      max_teams: 12,
      group_size: 12,
      is_multi_stage: false,
      is_multiple_days: false,
      entry_fee: 30,
      stages: [],
    },
  },
  {
    name: "Open Qualifier (Small)",
    description: "Unlimited registration → Qualifier → Finals. Best for 30-50 team community tournaments.",
    game: null,
    icon: "🏅",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "unlimited",
      max_teams: null,
      group_size: 16,
      is_multi_stage: true,
      is_multiple_days: true,
      entry_fee: 30,
      stages: [
        { stage_name: "Qualifier", stage_type: "qualifier", teams_per_group: 16, qualify_count: 4, seeding_method: "random" },
        { stage_name: "Grand Finals", stage_type: "final", teams_per_group: 16, qualify_count: null, seeding_method: "serpentine" },
      ],
    },
  },
  {
    name: "Open Qualifier (Medium)",
    description: "Unlimited registration → Qualifier → Semi-Finals → Finals. Best for 50-150 team tournaments.",
    game: null,
    icon: "🏆",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "unlimited",
      max_teams: null,
      group_size: 16,
      is_multi_stage: true,
      is_multiple_days: true,
      entry_fee: 50,
      stages: [
        { stage_name: "Qualifier Round 1", stage_type: "qualifier", teams_per_group: 16, qualify_count: 4, seeding_method: "random" },
        { stage_name: "Semi-Finals", stage_type: "semifinal", teams_per_group: 16, qualify_count: 4, seeding_method: "serpentine" },
        { stage_name: "Grand Finals", stage_type: "final", teams_per_group: 16, qualify_count: null, seeding_method: "serpentine" },
      ],
    },
  },
  {
    name: "Open Qualifier (Large)",
    description: "Unlimited registration → Q1 → Q2 → Semi-Finals → Finals. Ideal for 150+ team major events.",
    game: null,
    icon: "👑",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "unlimited",
      max_teams: null,
      group_size: 16,
      is_multi_stage: true,
      is_multiple_days: true,
      entry_fee: 50,
      stages: [
        { stage_name: "Qualifier Round 1", stage_type: "qualifier", teams_per_group: 16, qualify_count: 8, seeding_method: "random" },
        { stage_name: "Qualifier Round 2", stage_type: "qualifier", teams_per_group: 16, qualify_count: 4, seeding_method: "serpentine" },
        { stage_name: "Semi-Finals", stage_type: "semifinal", teams_per_group: 16, qualify_count: 4, seeding_method: "serpentine" },
        { stage_name: "Grand Finals", stage_type: "final", teams_per_group: 16, qualify_count: null, seeding_method: "serpentine" },
      ],
    },
  },
  {
    name: "League Format",
    description: "64 teams in 4 groups of 16. Group stage → Playoffs. Round-robin league style.",
    game: null,
    icon: "🏟️",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "finite",
      max_teams: 64,
      group_size: 16,
      is_multi_stage: true,
      is_multiple_days: true,
      entry_fee: 50,
      stages: [
        { stage_name: "Group Stage", stage_type: "qualifier", teams_per_group: 16, qualify_count: 4, seeding_method: "serpentine" },
        { stage_name: "Playoffs", stage_type: "final", teams_per_group: 16, qualify_count: null, seeding_method: "serpentine" },
      ],
    },
  },
  {
    name: "Free Entry Scrim",
    description: "Free-to-enter 16-team practice scrim. No entry fee, quick single-day format.",
    game: null,
    icon: "🎮",
    is_builtin: true,
    config: {
      format: "points",
      registration_type: "finite",
      max_teams: 16,
      group_size: 16,
      is_multi_stage: false,
      is_multiple_days: false,
      entry_fee: 0,
      stages: [],
    },
  },
];

// =============================================================================
// Group Generation Engine
// =============================================================================

export interface GroupDistribution {
  groupIndex: number;
  groupName: string;
  teamCount: number;
  teams: { teamId: string; seed: number }[];
}

/**
 * Calculate how teams should be distributed across groups.
 * Returns a preview (does NOT write to DB).
 *
 * Algorithm:
 * - numGroups = ceil(totalTeams / groupSize)
 * - basePerGroup = floor(totalTeams / numGroups)
 * - remainder = totalTeams % numGroups
 * - First `remainder` groups get (basePerGroup + 1) teams
 * - This ensures balanced groups (e.g., 50 teams → [13, 13, 12, 12] not [16, 16, 16, 2])
 */
export function calculateGroupDistribution(
  teams: { id: string; seed?: number }[],
  groupSize: number,
  seedingMethod: "random" | "serpentine" | "manual"
): GroupDistribution[] {
  const totalTeams = teams.length;
  if (totalTeams === 0) return [];

  // Clone and prepare teams
  let orderedTeams = [...teams];

  if (seedingMethod === "random") {
    // Fisher-Yates shuffle
    for (let i = orderedTeams.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [orderedTeams[i], orderedTeams[j]] = [orderedTeams[j], orderedTeams[i]];
    }
  } else if (seedingMethod === "serpentine") {
    // Sort by seed (lower = better), then apply snake draft
    orderedTeams.sort((a, b) => (a.seed ?? Infinity) - (b.seed ?? Infinity));
  }
  // "manual" → keep order as provided

  const numGroups = Math.ceil(totalTeams / groupSize);
  const basePerGroup = Math.floor(totalTeams / numGroups);
  const remainder = totalTeams % numGroups;

  // Initialize groups
  const groups: GroupDistribution[] = [];
  for (let g = 0; g < numGroups; g++) {
    const teamCount = g < remainder ? basePerGroup + 1 : basePerGroup;
    groups.push({
      groupIndex: g,
      groupName: `Group ${String.fromCharCode(65 + (g % 26))}${g >= 26 ? Math.floor(g / 26) : ""}`,
      teamCount,
      teams: [],
    });
  }

  const startingSlot = 5;

  if (seedingMethod === "serpentine") {
    // Snake draft: 1→A, 2→B, 3→C, 4→D, 5→D, 6→C, 7→B, 8→A, ...
    let forward = true;
    let groupIdx = 0;

    for (const team of orderedTeams) {
      // Find next group that still needs teams
      while (groups[groupIdx].teams.length >= groups[groupIdx].teamCount) {
        if (forward) {
          groupIdx++;
          if (groupIdx >= numGroups) {
            forward = false;
            groupIdx = numGroups - 1;
          }
        } else {
          groupIdx--;
          if (groupIdx < 0) {
            forward = true;
            groupIdx = 0;
          }
        }
      }

      // Slot starts from startingSlot (5) within each group
      const slotInGroup = startingSlot + groups[groupIdx].teams.length;
      groups[groupIdx].teams.push({ teamId: team.id, seed: slotInGroup });

      // Move to next group in snake order
      if (forward) {
        groupIdx++;
        if (groupIdx >= numGroups) {
          forward = false;
          groupIdx = numGroups - 1;
        }
      } else {
        groupIdx--;
        if (groupIdx < 0) {
          forward = true;
          groupIdx = 0;
        }
      }
    }
  } else {
    // Random or manual: fill groups sequentially
    let teamIdx = 0;
    for (const group of groups) {
      for (let t = 0; t < group.teamCount; t++) {
        if (teamIdx < orderedTeams.length) {
          const slotInGroup = startingSlot + group.teams.length;
          group.teams.push({ teamId: orderedTeams[teamIdx].id, seed: slotInGroup });
          teamIdx++;
        }
      }
    }
  }

  return groups;
}

/**
 * Preview what the stage pipeline would look like for a given team count and template.
 * Useful for showing admin: "248 teams → Q1: 16 groups → Q2: 4 groups → Finals: 1 group"
 */
export function previewStagePipeline(
  totalTeams: number,
  stages: TemplateStageConfig[]
): { stageName: string; stageType: string; teamCount: number; groupCount: number; teamsPerGroup: number }[] {
  const pipeline: { stageName: string; stageType: string; teamCount: number; groupCount: number; teamsPerGroup: number }[] = [];
  let currentTeams = totalTeams;

  for (const stage of stages) {
    const numGroups = Math.ceil(currentTeams / stage.teams_per_group);
    const basePerGroup = Math.floor(currentTeams / numGroups);
    const remainder = currentTeams % numGroups;

    // Use the larger group size for display (some groups have +1)
    const displayTeamsPerGroup = remainder > 0 ? basePerGroup + 1 : basePerGroup;

    pipeline.push({
      stageName: stage.stage_name,
      stageType: stage.stage_type,
      teamCount: currentTeams,
      groupCount: numGroups,
      teamsPerGroup: displayTeamsPerGroup,
    });

    // Calculate how many teams advance to next stage
    if (stage.qualify_count != null && stage.qualify_count > 0) {
      currentTeams = numGroups * stage.qualify_count;
    }
    // If qualify_count is null (final stage), pipeline ends
  }

  return pipeline;
}

/**
 * Check if a tournament uses unlimited registration
 */
export function isUnlimitedRegistration(tournament: {
  registration_type?: string;
  max_teams?: number | null;
}): boolean {
  return tournament.registration_type === "unlimited" || tournament.max_teams === null || tournament.max_teams === 0;
}

/**
 * Check if registration slots are available
 * Works for both finite and unlimited tournaments
 */
export function areSlotsAvailable(tournament: {
  registration_type?: string;
  max_teams?: number | null;
  status: string;
}, registeredCount: number): boolean {
  if (tournament.status !== "registration") return false;
  if (isUnlimitedRegistration(tournament)) return true;
  return registeredCount < (tournament.max_teams ?? Infinity);
}

export interface AutoGeneratedStagePlan {
  stage_name: string;
  stage_type: "qualifier" | "semifinal" | "final" | "survival";
  teams_per_group: number;
  qualify_count: number | null;
  seeding_method: "random" | "serpentine" | "manual";
  estimated_groups: number;
  teams_in: number;
  teams_out: number;
}

/**
 * Automatically compute optimal stages based on total registered teams and group size.
 *
 * Rules:
 * - If totalTeams <= groupSize: Just 1 stage (Grand Finals)
 * - If totalTeams <= groupSize * 2: 2 stages (Semi-Finals -> Grand Finals)
 * - If totalTeams > groupSize * 2: Q1 -> [Q2 if very large] -> Semi-Finals -> Grand Finals
 * - Calculates qualify_count per group so that the next stage fits cleanly into groups.
 */
export function autoGenerateStagePipeline(
  totalTeams: number,
  groupSize: number = 16
): AutoGeneratedStagePlan[] {
  if (totalTeams <= 0) return [];
  if (groupSize < 2) groupSize = 16;

  // Case 1: 1 single lobby needed
  if (totalTeams <= groupSize) {
    return [
      {
        stage_name: "Grand Finals",
        stage_type: "final",
        teams_per_group: groupSize,
        qualify_count: null,
        seeding_method: "random",
        estimated_groups: 1,
        teams_in: totalTeams,
        teams_out: totalTeams,
      },
    ];
  }

  // Target finalists: 1 lobby of groupSize (e.g. 16 teams)
  const finalLobbySize = groupSize;
  const stages: AutoGeneratedStagePlan[] = [];

  // Work backwards from Grand Finals
  // Example for 100 teams, groupSize 16:
  // Grand Finals: 16 teams (1 group)
  // Semi-Finals: 32 teams (2 groups of 16, top 8 qualify to finals)
  // Qualifier Round 1: 100 teams (~7 groups of 14-15, top 4-5 qualify to Semi-Finals)
  
  if (totalTeams <= groupSize * 2) {
    // 2 Stages: Semi-Finals -> Grand Finals
    const semiGroups = Math.ceil(totalTeams / groupSize); // 2 groups
    const qualifyPerGroup = Math.floor(finalLobbySize / semiGroups); // e.g. 8 per group

    stages.push({
      stage_name: "Semi-Finals",
      stage_type: "semifinal",
      teams_per_group: groupSize,
      qualify_count: qualifyPerGroup,
      seeding_method: "random",
      estimated_groups: semiGroups,
      teams_in: totalTeams,
      teams_out: semiGroups * qualifyPerGroup,
    });

    stages.push({
      stage_name: "Grand Finals",
      stage_type: "final",
      teams_per_group: groupSize,
      qualify_count: null,
      seeding_method: "serpentine",
      estimated_groups: 1,
      teams_in: semiGroups * qualifyPerGroup,
      teams_out: semiGroups * qualifyPerGroup,
    });

    return stages;
  }

  if (totalTeams <= groupSize * 8) {
    // 3 Stages: Qualifier -> Semi-Finals (2 groups = 32 teams) -> Grand Finals (16 teams)
    const semiFinalTeams = groupSize * 2; // e.g. 32 teams
    const q1Groups = Math.ceil(totalTeams / groupSize);
    // How many advance from each Q1 group to get ~semiFinalTeams
    let q1AdvancePerGroup = Math.round(semiFinalTeams / q1Groups);
    if (q1AdvancePerGroup < 1) q1AdvancePerGroup = 1;
    if (q1AdvancePerGroup > groupSize) q1AdvancePerGroup = Math.floor(groupSize / 2);

    const actualAdvancingToSemi = q1Groups * q1AdvancePerGroup;
    const semiGroups = Math.ceil(actualAdvancingToSemi / groupSize);
    const semiAdvancePerGroup = Math.max(1, Math.floor(finalLobbySize / semiGroups));

    stages.push({
      stage_name: "Qualifier Round 1",
      stage_type: "qualifier",
      teams_per_group: groupSize,
      qualify_count: q1AdvancePerGroup,
      seeding_method: "random",
      estimated_groups: q1Groups,
      teams_in: totalTeams,
      teams_out: actualAdvancingToSemi,
    });

    stages.push({
      stage_name: "Semi-Finals",
      stage_type: "semifinal",
      teams_per_group: groupSize,
      qualify_count: semiAdvancePerGroup,
      seeding_method: "serpentine",
      estimated_groups: semiGroups,
      teams_in: actualAdvancingToSemi,
      teams_out: semiGroups * semiAdvancePerGroup,
    });

    stages.push({
      stage_name: "Grand Finals",
      stage_type: "final",
      teams_per_group: groupSize,
      qualify_count: null,
      seeding_method: "serpentine",
      estimated_groups: 1,
      teams_in: semiGroups * semiAdvancePerGroup,
      teams_out: semiGroups * semiAdvancePerGroup,
    });

    return stages;
  }

  // 4 Stages for mega events (> 128 teams, e.g. 200 - 500 teams):
  // Round 1 (Open Qualifiers) -> Round 2 (Quarter-Finals) -> Semi-Finals -> Grand Finals
  const q2Target = groupSize * 4; // 64 teams
  const q1Groups = Math.ceil(totalTeams / groupSize);
  let q1Advance = Math.max(1, Math.round(q2Target / q1Groups));
  const actualQ2Teams = q1Groups * q1Advance;

  const q2Groups = Math.ceil(actualQ2Teams / groupSize);
  const semiTarget = groupSize * 2; // 32 teams
  let q2Advance = Math.max(1, Math.round(semiTarget / q2Groups));
  const actualSemiTeams = q2Groups * q2Advance;

  const semiGroups = Math.ceil(actualSemiTeams / groupSize);
  const semiAdvance = Math.max(1, Math.floor(finalLobbySize / semiGroups));

  stages.push({
    stage_name: "Qualifier Round 1",
    stage_type: "qualifier",
    teams_per_group: groupSize,
    qualify_count: q1Advance,
    seeding_method: "random",
    estimated_groups: q1Groups,
    teams_in: totalTeams,
    teams_out: actualQ2Teams,
  });

  stages.push({
    stage_name: "Qualifier Round 2",
    stage_type: "qualifier",
    teams_per_group: groupSize,
    qualify_count: q2Advance,
    seeding_method: "serpentine",
    estimated_groups: q2Groups,
    teams_in: actualQ2Teams,
    teams_out: actualSemiTeams,
  });

  stages.push({
    stage_name: "Semi-Finals",
    stage_type: "semifinal",
    teams_per_group: groupSize,
    qualify_count: semiAdvance,
    seeding_method: "serpentine",
    estimated_groups: semiGroups,
    teams_in: actualSemiTeams,
    teams_out: semiGroups * semiAdvance,
  });

  stages.push({
    stage_name: "Grand Finals",
    stage_type: "final",
    teams_per_group: groupSize,
    qualify_count: null,
    seeding_method: "serpentine",
    estimated_groups: 1,
    teams_in: semiGroups * semiAdvance,
    teams_out: semiGroups * semiAdvance,
  });

  return stages;
}

