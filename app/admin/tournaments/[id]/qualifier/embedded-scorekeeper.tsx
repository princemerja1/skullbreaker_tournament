"use client";

import React, { useState, useTransition, useEffect, useMemo, Fragment } from "react";
import {
  Gamepad2,
  CheckCircle2,
  AlertTriangle,
  Save,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  Crosshair,
} from "lucide-react";
import { bulkSubmitMatchScores } from "@/app/actions/v2-admin";
import { calculateMatchPoints } from "@/lib/utils";

interface ScorekeeperMatch {
  id: string;
  round_name: string;
  map_name?: string;
  status: "pending" | "active" | "completed";
  stage_id: string | null;
  stage_group_id: string | null;
  room_id?: string | null;
  room_pass?: string | null;
  is_verified?: boolean;
}

interface ScorekeeperTeam {
  team_id: string;
  team_name: string;
  logo_url?: string | null;
  is_disqualified?: boolean;
}

interface ScorekeeperPlayer {
  id: string;
  player_name: string;
  tournament_team_id: string;
  is_disqualified?: boolean;
}

interface EmbeddedScorekeeperProps {
  tournamentId: string;
  stageId: string;
  stageName: string;
  matches: ScorekeeperMatch[];
  groups: {
    id: string;
    group_name: string;
    teams: ScorekeeperTeam[];
  }[];
  pointSystem?: any;
  players?: ScorekeeperPlayer[];
  initialMatchResults?: any[];
  initialPlayerResults?: any[];
  onScoresSaved?: () => void;
}

interface RowScore {
  placement: number | "";
  kills: number | "";
  penaltyPoints: number;
  penaltyReason: string;
  playerKills: Record<string, number | "">;
}

export function EmbeddedScorekeeper({
  tournamentId,
  stageId,
  stageName,
  matches = [],
  groups = [],
  pointSystem,
  players = [],
  initialMatchResults = [],
  initialPlayerResults = [],
  onScoresSaved,
}: EmbeddedScorekeeperProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    matches[0]?.id || ""
  );
  const [scores, setScores] = useState<Record<string, RowScore>>({});
  const [expandedTeams, setExpandedTeams] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();
  const [isFormUnlocked, setIsFormUnlocked] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedMatch = matches.find((m) => m.id === selectedMatchId) || matches[0];
  const selectedGroup = groups.find((g) => g.id === selectedMatch?.stage_group_id);
  const participatingTeams = selectedGroup?.teams || [];

  const playersByTeam = useMemo(() => {
    const map = new Map<string, ScorekeeperPlayer[]>();
    for (const p of players) {
      if (p.is_disqualified) continue;
      const list = map.get(p.tournament_team_id) || [];
      list.push(p);
      map.set(p.tournament_team_id, list);
    }
    return map;
  }, [players]);

  // Pre-hydrate scores when match selection changes
  useEffect(() => {
    if (!selectedMatch) return;
    const hydrated: Record<string, RowScore> = {};
    const matchResForSelected = initialMatchResults.filter(
      (r) => r.match_id === selectedMatch.id
    );
    const playerResForSelected = initialPlayerResults.filter(
      (pr) => pr.match_id === selectedMatch.id
    );

    for (const r of matchResForSelected) {
      hydrated[r.team_id] = {
        placement: r.placement > 0 ? r.placement : "",
        kills: typeof r.kills === "number" ? r.kills : "",
        penaltyPoints: r.penalty_points || 0,
        penaltyReason: r.penalty_reason || "",
        playerKills: {},
      };
    }

    for (const pr of playerResForSelected) {
      if (!hydrated[pr.team_id]) {
        hydrated[pr.team_id] = {
          placement: "",
          kills: "",
          penaltyPoints: 0,
          penaltyReason: "",
          playerKills: {},
        };
      }
      hydrated[pr.team_id].playerKills[pr.player_id] = pr.kills ?? 0;
    }

    setScores(hydrated);
  }, [selectedMatch?.id, initialMatchResults, initialPlayerResults]);

  // Validation checks
  const placements = Object.values(scores)
    .map((s) => s.placement)
    .filter((p): p is number => typeof p === "number" && p > 0);

  const hasDuplicatePlacements = new Set(placements).size !== placements.length;
  const totalKills = Object.values(scores).reduce(
    (acc, curr) => acc + (typeof curr.kills === "number" ? curr.kills : 0),
    0
  );

  const isMatchCompleted = selectedMatch?.status === "completed";
  const isReadOnly = isMatchCompleted && !isFormUnlocked;

  const handleRowChange = (teamId: string, field: keyof Omit<RowScore, "playerKills">, value: any) => {
    setScores((prev) => ({
      ...prev,
      [teamId]: {
        placement: prev[teamId]?.placement ?? "",
        kills: prev[teamId]?.kills ?? "",
        penaltyPoints: prev[teamId]?.penaltyPoints ?? 0,
        penaltyReason: prev[teamId]?.penaltyReason ?? "",
        playerKills: prev[teamId]?.playerKills ?? {},
        [field]: value,
      },
    }));
  };

  const handlePlayerKillChange = (teamId: string, playerId: string, value: number | "") => {
    setScores((prev) => {
      const prevRow = prev[teamId] || {
        placement: "",
        kills: "",
        penaltyPoints: 0,
        penaltyReason: "",
        playerKills: {},
      };
      const nextPlayerKills = {
        ...prevRow.playerKills,
        [playerId]: value,
      };
      const summedPlayerKills = Object.values(nextPlayerKills).reduce<number>(
        (sum, k) => sum + (typeof k === "number" ? k : 0),
        0
      );
      return {
        ...prev,
        [teamId]: {
          ...prevRow,
          kills: summedPlayerKills,
          playerKills: nextPlayerKills,
        },
      };
    });
  };

  const toggleExpandTeam = (teamId: string) => {
    setExpandedTeams((prev) => ({ ...prev, [teamId]: !prev[teamId] }));
  };

  const handleSaveScores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatch) return;

    if (hasDuplicatePlacements) {
      setErrorMessage("Error: Duplicate placements detected. Each team must have a unique rank (1 to N).");
      return;
    }

    setErrorMessage(null);
    setSaveSuccess(false);

    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.append("match_id", selectedMatch.id);
        fd.append("tournament_id", tournamentId);

        const teamIds = participatingTeams.map((t) => t.team_id);
        fd.append("team_ids", teamIds.join(","));

        for (const teamId of teamIds) {
          const row = scores[teamId] || {
            placement: 0,
            kills: 0,
            penaltyPoints: 0,
            penaltyReason: "",
            playerKills: {},
          };
          const placeNum = typeof row.placement === "number" ? row.placement : 0;
          const killsNum = typeof row.kills === "number" ? row.kills : 0;
          const penNum = row.penaltyPoints || 0;
          const computedPoints = calculateMatchPoints(
            placeNum,
            killsNum,
            penNum,
            pointSystem
          );

          fd.append(`placement_${teamId}`, placeNum.toString());
          fd.append(`kills_${teamId}`, killsNum.toString());
          fd.append(`points_${teamId}`, computedPoints.toString());
          fd.append(`penalty_points_${teamId}`, penNum.toString());
          if (row.penaltyReason) {
            fd.append(`penalty_reason_${teamId}`, row.penaltyReason);
          }

          // Append per-player kills whenever entered so MVP Counter stays populated
          for (const [playerId, pKills] of Object.entries(row.playerKills || {})) {
            if (typeof pKills === "number") {
              fd.append(`player_kill_${teamId}_${playerId}`, pKills.toString());
            }
          }
        }

        await bulkSubmitMatchScores(fd);
        setSaveSuccess(true);
        setIsFormUnlocked(false);
        if (onScoresSaved) onScoresSaved();
        setTimeout(() => setSaveSuccess(false), 3000);
      } catch (err: any) {
        setErrorMessage(err.message || "Failed to save match scores");
      }
    });
  };

  if (!matches || matches.length === 0) {
    return (
      <div className="p-12 text-center bg-zinc-950 border border-dashed border-zinc-800 rounded-2xl text-zinc-400 text-xs">
        <Gamepad2 className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
        <p className="font-semibold text-zinc-300">No matches scheduled for this stage yet.</p>
        <p className="text-zinc-500 mt-1">Generate stage matches to unlock the live scorekeeper console.</p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-6">
      {/* Top Console Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
        <div>
          <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-amber-500" />
            Live Scorekeeper Console — {stageName}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Rapid keyboard results entry with live points preview, player MVP tracking, and automatic standings aggregation.
          </p>
        </div>

        {/* Match Selector Dropdown */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-zinc-400 font-medium">Select Match:</label>
          <select
            value={selectedMatchId}
            onChange={(e) => {
              setSelectedMatchId(e.target.value);
              setIsFormUnlocked(false);
            }}
            className="bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500 font-semibold"
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.round_name} {m.map_name ? `(${m.map_name})` : ""} — {m.status.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Match Status & Sanity Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-zinc-200">
            {selectedGroup?.group_name || "Lobby"}: {participatingTeams.length} Teams
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
              isMatchCompleted
                ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                : "bg-amber-950 text-amber-400 border border-amber-800"
            }`}
          >
            Status: {selectedMatch?.status}
          </span>
          {isMatchCompleted && (
            <span className="text-[10px] font-mono text-zinc-400">
              {isReadOnly ? "Scores Locked" : "Unlocked for Correction"}
            </span>
          )}
        </div>

        {/* Sanity Metrics */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className={hasDuplicatePlacements ? "text-red-400 font-bold" : "text-zinc-400"}>
            Placements Entered: {placements.length}/{participatingTeams.length}
          </span>
          <span className="text-zinc-400">
            Total Kills: <strong className="text-amber-400">{totalKills}</strong>
          </span>
        </div>
      </div>

      {/* Warnings & Messages */}
      {hasDuplicatePlacements && (
        <div className="flex items-center gap-2 p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-200 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
          <span>Duplicate placements detected! Every team must have a unique finishing rank.</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-200 text-xs">
          {errorMessage}
        </div>
      )}

      {saveSuccess && (
        <div className="flex items-center gap-2 p-3 bg-emerald-950/60 border border-emerald-800 rounded-xl text-emerald-200 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>Scores submitted successfully! Group standings and MVP stats aggregated cleanly.</span>
        </div>
      )}

      {/* Score Grid Form */}
      <form onSubmit={handleSaveScores} className="space-y-4">
        <div className="overflow-x-auto border border-zinc-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-900 text-zinc-400 border-b border-zinc-800 font-mono">
              <tr>
                <th className="py-2.5 px-3">Slot</th>
                <th className="py-2.5 px-3">Team Name</th>
                <th className="py-2.5 px-3 w-28">Placement (1-N)</th>
                <th className="py-2.5 px-3 w-24">Kills</th>
                <th className="py-2.5 px-3 w-28">Penalties (Pts)</th>
                <th className="py-2.5 px-3 w-24 text-center">Calc Pts</th>
                <th className="py-2.5 px-3">Penalty Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {participatingTeams.map((team, idx) => {
                const row = scores[team.team_id] || {
                  placement: "",
                  kills: "",
                  penaltyPoints: 0,
                  penaltyReason: "",
                  playerKills: {},
                };
                const teamPlayers = playersByTeam.get(team.team_id) || [];
                const isExpanded = !!expandedTeams[team.team_id];
                const previewPts = calculateMatchPoints(
                  typeof row.placement === "number" ? row.placement : 0,
                  typeof row.kills === "number" ? row.kills : 0,
                  row.penaltyPoints || 0,
                  pointSystem
                );

                return (
                  <Fragment key={team.team_id}>
                    <tr
                      className={`hover:bg-zinc-900/40 transition-colors ${
                        team.is_disqualified ? "opacity-40 bg-red-950/10" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono text-zinc-500 font-bold">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-zinc-200">
                        <div className="flex items-center gap-2">
                          {teamPlayers.length > 0 && !team.is_disqualified && (
                            <button
                              type="button"
                              onClick={() => toggleExpandTeam(team.team_id)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-amber-400"
                              title="Toggle per-player MVP kills"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3 h-3" />
                              ) : (
                                <ChevronRight className="w-3 h-3" />
                              )}
                              <Crosshair className="w-2.5 h-2.5" />
                            </button>
                          )}
                          <span>{team.team_name}</span>
                          {team.is_disqualified && (
                            <span className="ml-2 text-[10px] text-red-400 font-mono">
                              (DISQUALIFIED)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="1"
                          max={participatingTeams.length}
                          disabled={isReadOnly || team.is_disqualified}
                          value={row.placement}
                          onChange={(e) =>
                            handleRowChange(
                              team.team_id,
                              "placement",
                              e.target.value === "" ? "" : parseInt(e.target.value, 10)
                            )
                          }
                          placeholder="Rank"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-zinc-100 font-mono focus:outline-none focus:border-amber-500 disabled:opacity-50"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          disabled={isReadOnly || team.is_disqualified}
                          value={row.kills}
                          onChange={(e) =>
                            handleRowChange(
                              team.team_id,
                              "kills",
                              e.target.value === "" ? "" : parseInt(e.target.value, 10)
                            )
                          }
                          placeholder="Kills"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-zinc-100 font-mono focus:outline-none focus:border-amber-500 disabled:opacity-50"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          disabled={isReadOnly || team.is_disqualified}
                          value={row.penaltyPoints || ""}
                          onChange={(e) =>
                            handleRowChange(
                              team.team_id,
                              "penaltyPoints",
                              e.target.value === "" ? 0 : parseInt(e.target.value, 10)
                            )
                          }
                          placeholder="0"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-red-300 font-mono focus:outline-none focus:border-red-500 disabled:opacity-50"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-400">
                        {row.placement !== "" || row.kills !== "" || row.penaltyPoints > 0
                          ? `${previewPts} pts`
                          : "—"}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          disabled={isReadOnly || team.is_disqualified}
                          value={row.penaltyReason}
                          onChange={(e) =>
                            handleRowChange(team.team_id, "penaltyReason", e.target.value)
                          }
                          placeholder="Optional infraction rule"
                          className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-zinc-300 focus:outline-none focus:border-amber-500 disabled:opacity-50"
                        />
                      </td>
                    </tr>

                    {isExpanded && teamPlayers.length > 0 && (
                      <tr className="bg-zinc-900/30">
                        <td />
                        <td colSpan={6} className="py-2.5 px-3">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {teamPlayers.map((pl) => (
                              <div
                                key={pl.id}
                                className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5"
                              >
                                <span className="text-[11px] text-zinc-300 truncate font-medium">
                                  {pl.player_name}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  disabled={isReadOnly}
                                  value={row.playerKills?.[pl.id] ?? ""}
                                  onChange={(e) =>
                                    handlePlayerKillChange(
                                      team.team_id,
                                      pl.id,
                                      e.target.value === "" ? "" : parseInt(e.target.value, 10)
                                    )
                                  }
                                  placeholder="0"
                                  className="w-14 bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-right font-mono text-amber-300 focus:outline-none focus:border-amber-500 disabled:opacity-50"
                                />
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          {isMatchCompleted ? (
            <div>
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={() => setIsFormUnlocked(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors"
                >
                  <Unlock className="w-3.5 h-3.5 text-amber-400" />
                  Unlock for Score Correction
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsFormUnlocked(false)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-400 border border-zinc-700 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Cancel Correction
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setScores({})}
              disabled={isReadOnly || isPending}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-50"
            >
              Reset Form
            </button>
            <button
              type="submit"
              disabled={isReadOnly || isPending || hasDuplicatePlacements}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isPending ? "Submitting..." : isMatchCompleted ? "Save Correction" : "Submit Scores & Aggregate"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
