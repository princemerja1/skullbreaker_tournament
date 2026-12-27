import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { getPlacementPoints, calculateMatchPoints } from "@/lib/utils";
import {
  computeTeamStandings,
  computeMvpStandings,
  resolveMatchWinner,
} from "@/lib/standings";

describe("Standings, OBS Overlays, MVP Counter & Winners Engine", () => {
  const customFFPointSystem = {
    placement: { "1": 12, "2": 9, "3": 8, "4": 7 },
    kill_points: 1,
  };

  it("calculates placement and match points from custom point_system with penalty deductions", () => {
    expect(getPlacementPoints(1)).toBe(10); // default BGMI 10-pt system
    expect(getPlacementPoints(1, customFFPointSystem)).toBe(12);
    expect(getPlacementPoints(2, customFFPointSystem)).toBe(9);
    expect(calculateMatchPoints(1, 8, 3, customFFPointSystem)).toBe(17); // 12 + 8 - 3
  });

  it("excludes disqualified teams from OBS overlays & winners while sinking them to bottom on web tables", () => {
    const teams = [
      { id: "t1", team_name: "Cheaters", is_disqualified: true },
      { id: "t2", team_name: "Clean Champions", is_disqualified: false },
      { id: "t3", team_name: "Runners Up", is_disqualified: false },
    ];
    const matches = [{ id: "m1", round_name: "Match 3 " }];
    const matchResults = [
      { match_id: "m1", team_id: "t1", kills: 25, placement: 1, points: 35 },
      { match_id: "m1", team_id: "t2", kills: 10, placement: 2, points: 16 },
      { match_id: "m1", team_id: "t3", kills: 5, placement: 3, points: 10 },
    ];

    // OBS Overlays & Winners exclude DQ teams completely and match trailing-whitespace round names
    const obsWinners = computeTeamStandings({
      teams,
      matches,
      matchResults,
      round: "Match 3",
      excludeDisqualified: true,
    });
    expect(obsWinners.map((t) => t.id)).toEqual(["t2", "t3"]);

    // Public Point Table keeps DQ team visible at the very bottom
    const webStandings = computeTeamStandings({
      teams,
      matches,
      matchResults,
      round: "Overall",
      excludeDisqualified: false,
    });
    expect(webStandings.map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
  });

  it("uses configured point_system placement points consistently for tiebreaking across Leaderboard & Winners", () => {
    const pointSystem = {
      placement: { "1": 15, "2": 12, "3": 10, "4": 2 },
      kill_points: 1,
    };
    const teams = [
      { id: "a", team_name: "Alpha" },
      { id: "b", team_name: "Bravo" },
    ];
    const matches = [{ id: "m1", round_name: "Round 1" }];
    // Both tied at 20 total points; Alpha placed #2 (12 pos pts + 8 kills), Bravo placed #4 (2 pos pts + 18 kills)
    const matchResults = [
      { match_id: "m1", team_id: "a", placement: 2, kills: 8, points: 20 },
      { match_id: "m1", team_id: "b", placement: 4, kills: 18, points: 20 },
    ];

    const ranked = computeTeamStandings({
      teams,
      matches,
      matchResults,
      pointSystem,
      round: "Overall",
      excludeDisqualified: true,
    });
    expect(ranked[0].id).toBe("a");
    expect(ranked[0].total_pos_pts).toBe(12);
  });

  it("determines multi-stage Overall Champions from Grand Finals instead of summing Qualifier rounds", () => {
    const teams = [
      { id: "q-farmer", team_name: "Qualifier Farmer" },
      { id: "finals-champ", team_name: "Grand Finals Champ" },
    ];
    const stages = [
      {
        id: "stg-q1",
        stage_order: 1,
        stage_type: "qualifier",
        points_carry_forward: false,
        stage_groups: [
          {
            id: "grp-q1",
            stage_group_teams: [{ team_id: "q-farmer" }, { team_id: "finals-champ" }],
          },
        ],
      },
      {
        id: "stg-final",
        stage_order: 2,
        stage_type: "final",
        points_carry_forward: false,
        stage_groups: [
          {
            id: "grp-final",
            stage_group_teams: [{ team_id: "q-farmer" }, { team_id: "finals-champ" }],
          },
        ],
      },
    ];
    const matches = [
      { id: "m-q1", round_name: "Q1 Match 1", stage_id: "stg-q1" },
      { id: "m-fin", round_name: "Finals Match 1", stage_id: "stg-final" },
    ];
    const matchResults = [
      // Qualifier Farmer scored 60 in Q1, only 5 in Finals (sum = 65)
      { match_id: "m-q1", team_id: "q-farmer", placement: 1, kills: 50, points: 60 },
      { match_id: "m-fin", team_id: "q-farmer", placement: 10, kills: 5, points: 5 },
      // Finals Champ scored 20 in Q1, 35 in Finals (sum = 55, Finals = 35)
      { match_id: "m-q1", team_id: "finals-champ", placement: 2, kills: 14, points: 20 },
      { match_id: "m-fin", team_id: "finals-champ", placement: 1, kills: 25, points: 35 },
    ];

    const champions = computeTeamStandings({
      teams,
      matches,
      matchResults,
      stages,
      round: "Overall",
      excludeDisqualified: true,
      preferFinalStageForOverall: true,
    });

    expect(champions[0].id).toBe("finals-champ");
    expect(champions[0].total_points).toBe(35);
  });

  it("excludes disqualified players & teams from MVP Counter and breaks ties by team points", () => {
    const teams = [
      { id: "t-dq", team_name: "DQ Squad", is_disqualified: true },
      { id: "t-rank2", team_name: "Rank 2 Squad", is_disqualified: false },
      { id: "t-rank1", team_name: "Rank 1 Squad", is_disqualified: false },
    ];
    const players = [
      { id: "p-dq-team", player_name: "CheaterTeamFrag", tournament_team_id: "t-dq", is_disqualified: false },
      { id: "p-dq-ind", player_name: "BannedPlayer", tournament_team_id: "t-rank1", is_disqualified: true },
      { id: "p-r2", player_name: "SilverFragger", tournament_team_id: "t-rank2", is_disqualified: false },
      { id: "p-r1", player_name: "GoldFragger", tournament_team_id: "t-rank1", is_disqualified: false },
    ];
    const matches = [{ id: "m1", round_name: "Round 1" }];
    const playerResults = [
      { match_id: "m1", player_id: "p-dq-team", kills: 30 },
      { match_id: "m1", player_id: "p-dq-ind", kills: 25 },
      { match_id: "m1", player_id: "p-r2", kills: 15 },
      { match_id: "m1", player_id: "p-r1", kills: 15 },
    ];
    const teamPoints = new Map([
      ["t-rank1", 50],
      ["t-rank2", 44],
    ]);

    const mvps = computeMvpStandings({
      players,
      teams,
      matches,
      playerResults,
      teamPointsByTeamId: teamPoints,
      round: "Overall",
      excludeDisqualified: true,
    });

    expect(mvps.map((p) => p.id)).toEqual(["p-r1", "p-r2"]);
    expect(mvps[0].ign).toBe("GoldFragger");
  });

  it("resolves MapSchedule match winner by highest non-DQ match points instead of NaN row order", () => {
    const teams = [
      { id: "first-row", team_name: "Random First Row", is_disqualified: false },
      { id: "dq-top", team_name: "DQ Team", is_disqualified: true },
      { id: "actual-winner", team_name: "Actual Match Winner", is_disqualified: false },
    ];
    const matchResults = [
      { match_id: "m1", team_id: "first-row", kills: 1, placement: 12, points: 1 },
      { match_id: "m1", team_id: "dq-top", kills: 20, placement: 1, points: 30 },
      { match_id: "m1", team_id: "actual-winner", kills: 12, placement: 1, points: 22 },
    ];

    const winner = resolveMatchWinner("m1", matchResults, teams);
    expect(winner?.id).toBe("actual-winner");
  });

  it("enforces strict 1920x1080 dimensions on all OBS overlays except InGameLeaderboard", () => {
    const overlayDir = path.join(process.cwd(), "app", "overlay", "[slug]");
    const fullHdOverlays = [
      "obs-controller.tsx",
      "leaderboard-overlay.tsx",
      "top-fraggers-overlay.tsx",
      "winners-overlay.tsx",
      "fullscreen-overlay.tsx",
      "map-schedule-overlay.tsx",
      "countdown-overlay.tsx",
      "stream-start-overlay.tsx",
      "stream-end-overlay.tsx",
      "points-updating-overlay.tsx",
      "animated-bg-overlay.tsx",
    ];

    for (const file of fullHdOverlays) {
      const src = fs.readFileSync(path.join(overlayDir, file), "utf-8");
      expect(src, `${file} must include strict w-[1920px] h-[1080px]`).toContain(
        "w-[1920px] h-[1080px]"
      );
      expect(src, `${file} must not retain legacy 2560px canvas`).not.toContain("2560px");
      expect(src, `${file} must not retain legacy 1600px canvas`).not.toContain("1600px");
    }

    const inGameSrc = fs.readFileSync(
      path.join(overlayDir, "in-game-leaderboard.tsx"),
      "utf-8"
    );
    expect(inGameSrc).not.toContain("w-[1920px]");
    expect(inGameSrc).toContain("w-[500px]");
  });
});
