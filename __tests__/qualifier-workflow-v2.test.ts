import { describe, it, expect, vi } from "vitest";
import { compareTeams, applyTieBreakers, detectCutoffTies, validateStageTransition } from "@/lib/qualifier-engine";
import { resolveCockpitState, ResolverInput } from "@/lib/cockpit-state-resolver";

describe("Qualifier Workflow v2 Comprehensive E2E Lifecycle", () => {
  it("Scenario 1 to 5: Stage 1 Setup ➔ Draw ➔ Matches ➔ Live Scoring ➔ Verification", () => {
    // 1. Initial State: Stage 1 Pending, 0 groups
    const state0 = resolveCockpitState({
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: [
        { id: "S1", stage_order: 1, stage_name: "Qualifiers", stage_type: "qualifier", status: "pending", teams_per_group: 12, qualify_count: 6, groups: [] },
        { id: "S2", stage_order: 2, stage_name: "Finals", stage_type: "final", status: "pending", teams_per_group: 12, qualify_count: null, groups: [] },
      ],
      matches: [],
      selectedStageId: "S1",
    });

    expect(state0.nextAction.type).toBe("REVIEW_DRAW");
    expect(state0.blockers.some((b) => b.type === "NO_GROUPS")).toBe(true);

    // 2. Draw Committed: Groups exist, 0 matches scheduled
    const activeStages = [
      {
        id: "S1",
        stage_order: 1,
        stage_name: "Qualifiers",
        stage_type: "qualifier" as const,
        status: "ongoing" as const,
        teams_per_group: 12,
        qualify_count: 6,
        groups: [
          { id: "G1", group_name: "Group A", group_order: 1, teams: [{ id: "gt1", team_id: "tm1", seed: 1, total_points: 0, total_kills: 0, is_qualified: null }] },
          { id: "G2", group_name: "Group B", group_order: 2, teams: [{ id: "gt2", team_id: "tm2", seed: 1, total_points: 0, total_kills: 0, is_qualified: null }] },
        ],
      },
      { id: "S2", stage_order: 2, stage_name: "Finals", stage_type: "final" as const, status: "pending" as const, teams_per_group: 12, qualify_count: null, groups: [] },
    ];

    const state1 = resolveCockpitState({
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: activeStages,
      matches: [],
      selectedStageId: "S1",
    });

    expect(state1.nextAction.type).toBe("GENERATE_MATCHES");
    expect(state1.blockers.some((b) => b.type === "NO_MATCHES")).toBe(true);

    // 3. Matches Scheduled: Lobbies need credentials
    const state2 = resolveCockpitState({
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: activeStages,
      matches: [
        { id: "M1", stage_id: "S1", stage_group_id: "G1", round_name: "Match 1", status: "pending", room_id: null },
      ],
      selectedStageId: "S1",
    });

    expect(state2.nextAction.type).toBe("DISPATCH_CREDENTIALS");

    // 4. Room Credentials Dispatched, Matches Live: Waiting for scores
    const state3 = resolveCockpitState({
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: activeStages,
      matches: [
        { id: "M1", stage_id: "S1", stage_group_id: "G1", round_name: "Match 1", status: "active", room_id: "1234", room_pass: "abcd" },
      ],
      selectedStageId: "S1",
    });

    expect(state3.nextAction.type).toBe("ENTER_RESULTS");

    // 5. Scores Submitted, Unverified
    const state4 = resolveCockpitState({
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: activeStages,
      matches: [
        { id: "M1", stage_id: "S1", stage_group_id: "G1", round_name: "Match 1", status: "completed", is_verified: false },
      ],
      selectedStageId: "S1",
    });

    expect(state4.nextAction.type).toBe("VERIFY_RESULTS");
    expect(state4.warnings.some((w) => w.type === "UNVERIFIED_SCORES")).toBe(true);
  });

  it("Scenario 6 to 10: Cutoff Tie Handling ➔ Resolution ➔ Advancement Ready", () => {
    // Stage 1 complete with a Level 5 Cutoff Tie at rank 2
    const tiedInput: ResolverInput = {
      tournament: { id: "T1", name: "Pro Series", status: "ongoing", verified_teams_count: 24 },
      stages: [
        {
          id: "S1",
          stage_order: 1,
          stage_name: "Qualifiers",
          stage_type: "qualifier",
          status: "ongoing",
          teams_per_group: 12,
          qualify_count: 2,
          groups: [
            {
              id: "G1",
              group_name: "Group A",
              group_order: 1,
              teams: [
                { id: "gt1", team_id: "tm1", seed: 1, total_points: 30, total_kills: 15, wwcd_count: 1, best_match_score: 20, is_qualified: true },
                { id: "gt2", team_id: "tm2", seed: 2, total_points: 20, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: true },
                { id: "gt3", team_id: "tm3", seed: 3, total_points: 20, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: false },
              ],
            },
          ],
        },
        {
          id: "S2",
          stage_order: 2,
          stage_name: "Finals",
          stage_type: "final",
          status: "pending",
          teams_per_group: 12,
          qualify_count: null,
          groups: [],
        },
      ],
      matches: [
        { id: "M1", stage_id: "S1", stage_group_id: "G1", round_name: "Match 1", status: "completed", is_verified: true },
      ],
      selectedStageId: "S1",
    };

    const tiedState = resolveCockpitState(tiedInput);
    expect(tiedState.nextAction.type).toBe("RESOLVE_TIE");
    expect(tiedState.nextAction.urgency).toBe("critical");
    expect(tiedState.blockers.some((b) => b.type === "CUTOFF_TIE")).toBe(true);

    // After Tiebreak Resolution: tm2 is awarded 21 points or ranked higher
    const resolvedInput: ResolverInput = {
      ...tiedInput,
      stages: [
        {
          ...tiedInput.stages[0],
          groups: [
            {
              ...tiedInput.stages[0].groups![0],
              teams: [
                { id: "gt1", team_id: "tm1", seed: 1, total_points: 30, total_kills: 15, wwcd_count: 1, best_match_score: 20, is_qualified: true },
                { id: "gt2", team_id: "tm2", seed: 2, total_points: 21, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: true },
                { id: "gt3", team_id: "tm3", seed: 3, total_points: 20, total_kills: 10, wwcd_count: 0, best_match_score: 12, is_qualified: false },
              ],
            },
          ],
        },
        tiedInput.stages[1],
      ],
    };

    const resolvedState = resolveCockpitState(resolvedInput);
    expect(resolvedState.nextAction.type).toBe("REVIEW_ADVANCEMENT");
    expect(resolvedState.blockers.length).toBe(0);
    expect(resolvedState.stagesProgress[0].isReadyForAdvancement).toBe(true);
  });

  it("Scenario 11: Cross-Stage Dependency & Illegal Transition Protection", () => {
    // Stage transition from pending -> completed is strictly rejected
    const invalidTrans = validateStageTransition("pending", "completed");
    expect(invalidTrans.valid).toBe(false);

    // Reopen from completed -> ongoing is valid for authorized roles
    const reopenTrans = validateStageTransition("completed", "ongoing");
    expect(reopenTrans.valid).toBe(true);
  });
});
