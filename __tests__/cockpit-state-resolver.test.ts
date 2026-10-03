import { describe, it, expect } from "vitest";
import { resolveCockpitState, ResolverInput } from "@/lib/cockpit-state-resolver";

describe("resolveCockpitState", () => {
  const baseInput: ResolverInput = {
    tournament: {
      id: "tourney-1",
      name: "SkullBreaker Invitational",
      status: "ongoing",
      verified_teams_count: 24,
    },
    stages: [
      {
        id: "stage-1",
        stage_order: 1,
        stage_name: "Round of 24",
        stage_type: "qualifier",
        status: "ongoing",
        teams_per_group: 12,
        qualify_count: 6,
        groups: [
          {
            id: "grp-a",
            group_name: "Group A",
            group_order: 1,
            teams: [
              { id: "t1", team_id: "team-1", seed: 1, total_points: 30, total_kills: 15, is_qualified: true },
              { id: "t2", team_id: "team-2", seed: 2, total_points: 25, total_kills: 10, is_qualified: true },
            ],
          },
        ],
      },
      {
        id: "stage-2",
        stage_order: 2,
        stage_name: "Grand Finals",
        stage_type: "final",
        status: "pending",
        teams_per_group: 12,
        qualify_count: null,
        groups: [],
      },
    ],
    matches: [
      {
        id: "m1",
        stage_id: "stage-1",
        stage_group_id: "grp-a",
        round_name: "Match 1",
        status: "completed",
        is_verified: true,
      },
      {
        id: "m2",
        stage_id: "stage-1",
        stage_group_id: "grp-a",
        round_name: "Match 2",
        status: "pending",
        room_id: "ROOM-123",
        room_pass: "PASS-123",
        is_verified: false,
      },
    ],
    selectedStageId: "stage-1",
  };

  it("identifies ENTER_RESULTS when matches are incomplete", () => {
    const result = resolveCockpitState(baseInput);
    expect(result.nextAction.type).toBe("ENTER_RESULTS");
    expect(result.activeStageId).toBe("stage-1");
    expect(result.stagesProgress[0].completedMatches).toBe(1);
    expect(result.stagesProgress[0].totalMatches).toBe(2);
    expect(result.stagesProgress[0].isReadyForAdvancement).toBe(false);
  });

  it("identifies VERIFY_RESULTS when all matches completed but unverified", () => {
    const input: ResolverInput = {
      ...baseInput,
      matches: [
        {
          id: "m1",
          stage_id: "stage-1",
          stage_group_id: "grp-a",
          round_name: "Match 1",
          status: "completed",
          is_verified: true,
        },
        {
          id: "m2",
          stage_id: "stage-1",
          stage_group_id: "grp-a",
          round_name: "Match 2",
          status: "completed",
          is_verified: false, // unverified!
        },
      ],
    };

    const result = resolveCockpitState(input);
    expect(result.nextAction.type).toBe("VERIFY_RESULTS");
    expect(result.warnings.some((w) => w.type === "UNVERIFIED_SCORES")).toBe(true);
  });

  it("identifies REVIEW_ADVANCEMENT when all matches completed, verified, and no cutoff ties", () => {
    const input: ResolverInput = {
      ...baseInput,
      matches: [
        {
          id: "m1",
          stage_id: "stage-1",
          stage_group_id: "grp-a",
          round_name: "Match 1",
          status: "completed",
          is_verified: true,
        },
        {
          id: "m2",
          stage_id: "stage-1",
          stage_group_id: "grp-a",
          round_name: "Match 2",
          status: "completed",
          is_verified: true,
        },
      ],
    };

    const result = resolveCockpitState(input);
    expect(result.nextAction.type).toBe("REVIEW_ADVANCEMENT");
    expect(result.stagesProgress[0].isReadyForAdvancement).toBe(true);
    expect(result.blockers.length).toBe(0);
  });

  it("identifies RESOLVE_TIE blocker when teams tie at cutoff boundary", () => {
    const input: ResolverInput = {
      ...baseInput,
      stages: [
        {
          ...baseInput.stages[0],
          qualify_count: 2, // Cutoff at rank 2
          groups: [
            {
              id: "grp-a",
              group_name: "Group A",
              group_order: 1,
              teams: [
                { id: "t1", team_id: "team-1", seed: 1, total_points: 30, total_kills: 15, wwcd_count: 1, best_match_score: 20, is_qualified: true },
                // Rank 2 and Rank 3 tied identically across all levels!
                { id: "t2", team_id: "team-2", seed: 2, total_points: 20, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: true },
                { id: "t3", team_id: "team-3", seed: 3, total_points: 20, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: false },
              ],
            },
          ],
        },
        baseInput.stages[1],
      ],
      matches: [
        { id: "m1", stage_id: "stage-1", stage_group_id: "grp-a", round_name: "M1", status: "completed", is_verified: true },
      ],
    };

    const result = resolveCockpitState(input);
    expect(result.nextAction.type).toBe("RESOLVE_TIE");
    expect(result.nextAction.urgency).toBe("critical");
    expect(result.blockers.some((b) => b.type === "CUTOFF_TIE")).toBe(true);
    expect(result.stagesProgress[0].isReadyForAdvancement).toBe(false);
  });

  it("identifies REVIEW_DRAW when stage has 0 groups", () => {
    const input: ResolverInput = {
      ...baseInput,
      stages: [
        {
          ...baseInput.stages[0],
          groups: [],
        },
        baseInput.stages[1],
      ],
      matches: [],
    };

    const result = resolveCockpitState(input);
    expect(result.nextAction.type).toBe("REVIEW_DRAW");
    expect(result.blockers.some((b) => b.type === "NO_GROUPS")).toBe(true);
  });

  it("identifies GENERATE_MATCHES when groups exist but 0 matches exist", () => {
    const input: ResolverInput = {
      ...baseInput,
      matches: [],
    };

    const result = resolveCockpitState(input);
    expect(result.nextAction.type).toBe("GENERATE_MATCHES");
    expect(result.blockers.some((b) => b.type === "NO_MATCHES")).toBe(true);
  });
});
