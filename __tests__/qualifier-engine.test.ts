import { describe, it, expect } from "vitest";
import {
  compareTeams,
  applyTieBreakers,
  detectCutoffTies,
  validateStageTransition,
  calculateCarryForwardPoints,
} from "@/lib/qualifier-engine";
import { TeamStanding } from "@/types/qualifier";

describe("compareTeams tiebreaker cascade", () => {
  const baseTeam: TeamStanding = {
    id: "sgt-1",
    team_id: "t-1",
    stage_group_id: "grp-1",
    seed: 1,
    is_bye: false,
    is_qualified: null,
    is_wildcard: false,
    qualification_rank: null,
    total_points: 50,
    total_kills: 20,
    wwcd_count: 1,
    best_match_score: 25,
    matches_played: 3,
    is_disqualified: false,
  };

  it("Level 0: Disqualified team always ranks lower regardless of points", () => {
    const activeTeam: TeamStanding = { ...baseTeam, total_points: 10 };
    const dqTeam: TeamStanding = { ...baseTeam, is_disqualified: true, total_points: 100 };

    expect(compareTeams(activeTeam, dqTeam)).toBeLessThan(0);
    expect(compareTeams(dqTeam, activeTeam)).toBeGreaterThan(0);
  });

  it("Level 1: Total Points DESC determines ranking when points differ", () => {
    const teamA: TeamStanding = { ...baseTeam, total_points: 60 };
    const teamB: TeamStanding = { ...baseTeam, total_points: 50 };

    expect(compareTeams(teamA, teamB)).toBeLessThan(0);
    expect(compareTeams(teamB, teamA)).toBeGreaterThan(0);
  });

  it("Level 2: Total Kills DESC breaks ties when points are equal", () => {
    const teamA: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 25 };
    const teamB: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 20 };

    expect(compareTeams(teamA, teamB)).toBeLessThan(0);
    expect(compareTeams(teamB, teamA)).toBeGreaterThan(0);
  });

  it("Level 3: WWCD count DESC breaks ties when points and kills are equal", () => {
    const teamA: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 20, wwcd_count: 2 };
    const teamB: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 20, wwcd_count: 1 };

    expect(compareTeams(teamA, teamB)).toBeLessThan(0);
    expect(compareTeams(teamB, teamA)).toBeGreaterThan(0);
  });

  it("Level 4: Best match score DESC breaks ties when L1-L3 are equal", () => {
    const teamA: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 20, wwcd_count: 1, best_match_score: 30 };
    const teamB: TeamStanding = { ...baseTeam, total_points: 50, total_kills: 20, wwcd_count: 1, best_match_score: 25 };

    expect(compareTeams(teamA, teamB)).toBeLessThan(0);
    expect(compareTeams(teamB, teamA)).toBeGreaterThan(0);
  });

  it("Level 5: Identical stats across all 5 levels return 0 (unresolvable)", () => {
    const teamA: TeamStanding = { ...baseTeam, team_id: "t-1" };
    const teamB: TeamStanding = { ...baseTeam, team_id: "t-2" };

    expect(compareTeams(teamA, teamB)).toBe(0);
  });
});

describe("applyTieBreakers", () => {
  it("deterministically sorts teams and sets qualification_rank sequentially", () => {
    const teams: TeamStanding[] = [
      { id: "1", team_id: "t-1", stage_group_id: "g", seed: 1, is_bye: false, is_qualified: null, is_wildcard: false, qualification_rank: null, total_points: 20, total_kills: 5, wwcd_count: 0, best_match_score: 10, matches_played: 1, is_disqualified: false },
      { id: "2", team_id: "t-2", stage_group_id: "g", seed: 2, is_bye: false, is_qualified: null, is_wildcard: false, qualification_rank: null, total_points: 40, total_kills: 10, wwcd_count: 1, best_match_score: 25, matches_played: 1, is_disqualified: false },
      { id: "3", team_id: "t-3", stage_group_id: "g", seed: 3, is_bye: false, is_qualified: null, is_wildcard: false, qualification_rank: null, total_points: 30, total_kills: 8, wwcd_count: 0, best_match_score: 15, matches_played: 1, is_disqualified: false },
    ];

    const ranked = applyTieBreakers(teams);
    expect(ranked.map((t) => t.team_id)).toEqual(["t-2", "t-3", "t-1"]);
    expect(ranked.map((t) => t.qualification_rank)).toEqual([1, 2, 3]);
  });
});

describe("detectCutoffTies", () => {
  const makeTeam = (id: string, points: number, kills: number): TeamStanding => ({
    id,
    team_id: id,
    stage_group_id: "g",
    seed: 1,
    is_bye: false,
    is_qualified: null,
    is_wildcard: false,
    qualification_rank: null,
    total_points: points,
    total_kills: kills,
    wwcd_count: 0,
    best_match_score: points,
    matches_played: 1,
    is_disqualified: false,
  });

  it("returns empty when no ties exist across cutoff boundary", () => {
    const teams = [
      makeTeam("t1", 50, 20),
      makeTeam("t2", 40, 15),
      makeTeam("t3", 30, 10),
      makeTeam("t4", 20, 5),
    ];
    const ranked = applyTieBreakers(teams);
    const flags = detectCutoffTies(ranked, 2);
    expect(flags).toHaveLength(0);
  });

  it("detects unresolvable tie when rank N and rank N+1 have identical stats", () => {
    const teams = [
      makeTeam("t1", 50, 20),
      makeTeam("t2", 30, 10), // Rank 2
      makeTeam("t3", 30, 10), // Rank 3 (tied with rank 2 at cutoff=2)
      makeTeam("t4", 10, 5),
    ];
    const ranked = applyTieBreakers(teams);
    const flags = detectCutoffTies(ranked, 2);

    expect(flags).toHaveLength(1);
    expect(flags[0].rank).toBe(2);
    expect(flags[0].tied_team_ids).toContain("t2");
    expect(flags[0].tied_team_ids).toContain("t3");
  });

  it("returns empty if cutoff is invalid (0 or >= length)", () => {
    const teams = [makeTeam("t1", 30, 10), makeTeam("t2", 30, 10)];
    expect(detectCutoffTies(teams, 0)).toHaveLength(0);
    expect(detectCutoffTies(teams, 2)).toHaveLength(0);
  });
});

describe("validateStageTransition", () => {
  it("allows valid transitions", () => {
    expect(validateStageTransition("pending", "group_draw").valid).toBe(true);
    expect(validateStageTransition("group_draw", "ongoing").valid).toBe(true);
    expect(validateStageTransition("ongoing", "completed").valid).toBe(true);
    expect(validateStageTransition("completed", "ongoing").valid).toBe(true); // Superadmin reopen
    expect(validateStageTransition("group_draw", "group_draw").valid).toBe(true); // Redraw
  });

  it("rejects invalid transitions", () => {
    expect(validateStageTransition("pending", "ongoing").valid).toBe(false);
    expect(validateStageTransition("pending", "completed").valid).toBe(false);
    expect(validateStageTransition("completed", "pending").valid).toBe(false);
    expect(validateStageTransition("completed", "group_draw").valid).toBe(false);
  });
});

describe("calculateCarryForwardPoints", () => {
  it("returns empty object when pointsCarryForward is false", () => {
    const teams: TeamStanding[] = [
      { id: "1", team_id: "t1", stage_group_id: "g", seed: 1, is_bye: false, is_qualified: true, is_wildcard: false, qualification_rank: 1, total_points: 100, total_kills: 40, wwcd_count: 2, best_match_score: 30, matches_played: 3 },
    ];
    const res = calculateCarryForwardPoints(teams, false);
    expect(Object.keys(res)).toHaveLength(0);
  });

  it("extracts stats for qualified teams when pointsCarryForward is true", () => {
    const teams: TeamStanding[] = [
      { id: "1", team_id: "t1", stage_group_id: "g", seed: 1, is_bye: false, is_qualified: true, is_wildcard: false, qualification_rank: 1, total_points: 100, total_kills: 40, wwcd_count: 2, best_match_score: 30, matches_played: 3 },
      { id: "2", team_id: "t2", stage_group_id: "g", seed: 2, is_bye: false, is_qualified: false, is_wildcard: false, qualification_rank: 2, total_points: 20, total_kills: 5, wwcd_count: 0, best_match_score: 10, matches_played: 3 },
    ];
    const res = calculateCarryForwardPoints(teams, true);
    expect(res["t1"]).toBeDefined();
    expect(res["t1"].total_points).toBe(100);
    expect(res["t1"].total_kills).toBe(40);
    expect(res["t1"].wwcd_count).toBe(2);
    expect(res["t2"]).toBeUndefined(); // Eliminated team not carried forward
  });
});
