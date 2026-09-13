"use client";

import { useState } from "react";
import { LeaderboardEntry, Settings } from "@/types";
import { formatRank, getPlacementPoints } from "@/lib/utils";
import { Trophy, Medal, Sparkles, Skull, Target } from "lucide-react";

interface LeaderboardTabsProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function LeaderboardTabs({ entries, settings }: LeaderboardTabsProps) {
  const [activeTab, setActiveTab] = useState<"overall" | "r1" | "r2" | "r3">(
    "overall",
  );

  const getRoundData = (round: "r1" | "r2" | "r3") => {
    return entries
      .map((entry) => {
        const kills =
          round === "r1"
            ? entry.r1_kills
            : round === "r2"
              ? entry.r2_kills
              : entry.r3_kills;
        const rank =
          round === "r1"
            ? entry.r1_rank
            : round === "r2"
              ? entry.r2_rank
              : entry.r3_rank;
        const placementPts = getPlacementPoints(rank);
        const roundPoints = kills + placementPts;
        return {
          id: entry.id,
          team_id: entry.team_id,
          team: entry.team,
          kills,
          rank,
          placementPts,
          roundPoints,
        };
      })
      .sort((a, b) => {
        if (b.roundPoints !== a.roundPoints) {
          return b.roundPoints - a.roundPoints;
        }
        if (b.placementPts !== a.placementPts) {
          return b.placementPts - a.placementPts;
        }
        return b.kills - a.kills;
      });
  };

  const tabs = [
    { id: "overall", label: "Overall" },
    { id: "r1", label: `Round 1 (${settings.r1_map || "Erangel"})` },
    { id: "r2", label: `Round 2 (${settings.r2_map || "Miramar"})` },
    { id: "r3", label: `Round 3 (${settings.r3_map || "Sanhok"})` },
  ];

  return (
    <div className="space-y-6">
      {/* Desktop tabs list bar */}
      <div className="hidden sm:flex border-b border-zinc-900 overflow-x-auto whitespace-nowrap scrollbar-none touch-pan-x touch-manipulation">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`shrink-0 min-w-[120px] px-4 py-3 border-b-2 text-xs sm:text-sm font-bold tracking-wider font-orbitron transition-all cursor-pointer select-none touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              activeTab === tab.id
                ? "border-brand text-brand-hover bg-brand/5"
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mobile dropdown */}
      <div className="sm:hidden">
        <label className="block text-xs font-medium uppercase tracking-[0.24em] text-zinc-400 mb-2">
          View
        </label>
        <select
          value={activeTab}
          onChange={(event) => setActiveTab(event.target.value as any)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950/90 px-4 py-3 text-sm text-white outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          {tabs.map((tab) => (
            <option key={tab.id} value={tab.id}>
              {tab.label}
            </option>
          ))}
        </select>
      </div>

      {/* Leaderboard content rendering */}
      {activeTab === "overall" ? (
        <>
          {/* Desktop Table - Overall */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/20 bgmi-metallic-card shadow-2xl">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/60 font-teko uppercase tracking-wider text-zinc-400 text-[15px]">
                <tr>
                  <th className="px-4 py-3.5 text-brand font-bold text-center w-16">
                    Rank
                  </th>
                  <th className="px-4 py-3.5 font-bold">Team</th>
                  <th
                    className="px-4 py-3.5 text-center border-l border-zinc-900"
                    colSpan={2}
                  >
                    Round 1
                    <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">
                      ({settings.r1_map || "Erangel"})
                    </span>
                  </th>
                  <th
                    className="px-4 py-3.5 text-center border-l border-zinc-900"
                    colSpan={2}
                  >
                    Round 2
                    <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">
                      ({settings.r2_map || "Miramar"})
                    </span>
                  </th>
                  <th
                    className="px-4 py-3.5 text-center border-l border-zinc-900"
                    colSpan={2}
                  >
                    Round 3
                    <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">
                      ({settings.r3_map || "Sanhok"})
                    </span>
                  </th>
                  <th
                    className="px-4 py-3.5 text-zinc-300 text-center border-l border-zinc-900"
                    colSpan={2}
                  >
                    Total Stats
                  </th>
                  <th className="px-4 py-3.5 text-brand text-right border-l border-zinc-900">
                    Total Points
                  </th>
                </tr>
                <tr className="border-b border-zinc-900 bg-zinc-900/30 text-[10px] font-mono text-zinc-500">
                  <th></th>
                  <th></th>
                  <th className="px-2 py-2 text-center border-l border-zinc-900">
                    Finishes
                  </th>
                  <th className="px-2 py-2 text-center">Rank</th>
                  <th className="px-2 py-2 text-center border-l border-zinc-900">
                    Finishes
                  </th>
                  <th className="px-2 py-2 text-center">Rank</th>
                  <th className="px-2 py-2 text-center border-l border-zinc-900">
                    Finishes
                  </th>
                  <th className="px-2 py-2 text-center">Rank</th>
                  <th className="px-2 py-2 text-center border-l border-zinc-900">
                    Finishes
                  </th>
                  <th className="px-2 py-2 text-center">Place</th>
                  <th className="px-4 py-2 text-right border-l border-zinc-900"></th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                {entries.map((entry, i) => {
                  const rank = entry.rank ?? i + 1;
                  const rankBadge =
                    rank === 1 ? (
                      <div className="flex items-center justify-center gap-1 text-yellow-500 font-bold">
                        <Trophy className="h-4 w-4" /> 1
                      </div>
                    ) : rank === 2 ? (
                      <div className="flex items-center justify-center gap-1 text-zinc-300 font-bold">
                        <Medal className="h-4 w-4" /> 2
                      </div>
                    ) : rank === 3 ? (
                      <div className="flex items-center justify-center gap-1 text-amber-600 font-bold">
                        <Medal className="h-4 w-4" /> 3
                      </div>
                    ) : (
                      <span className="text-zinc-500 font-bold">#{rank}</span>
                    );

                  return (
                    <tr
                      key={entry.id}
                      className={`border-b border-zinc-900/50 transition-colors ${
                        rank === 1 ? "bg-yellow-500/[0.02]" : ""
                      } hover:bg-zinc-900/40`}
                    >
                      <td className="px-4 py-4 text-center font-orbitron font-bold">
                        {rankBadge}
                      </td>
                      <td className="px-4 py-4 font-sans font-bold text-zinc-200">
                        <div className="flex items-center gap-3">
                          {entry.team?.logo_url ? (
                            <img
                              src={entry.team.logo_url}
                              alt={entry.team.team_name}
                              className={`h-7 w-7 rounded-full object-cover border ${
                                rank === 1
                                  ? "border-yellow-500/60"
                                  : "border-zinc-800"
                              } bg-zinc-900`}
                            />
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-zinc-880 flex items-center justify-center text-[9px] text-zinc-400 font-bold border border-zinc-700">
                              {entry.team?.team_name
                                .slice(0, 2)
                                .toUpperCase() ?? "—"}
                            </div>
                          )}
                          <div>
                            <span className="tracking-wide text-sm">
                              {entry.team?.team_name ?? "—"}
                            </span>
                            <span className="block text-[9px] text-zinc-500 font-mono font-normal">
                              ID: {entry.team?.registration_id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* R1 */}
                      <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">
                        {entry.r1_kills}
                      </td>
                      <td className="px-2 py-4 text-center text-zinc-300">
                        {entry.r1_rank > 0 ? (
                          <span>
                            #{entry.r1_rank}
                            <span className="text-[10px] text-zinc-500 ml-1">
                              ({getPlacementPoints(entry.r1_rank)})
                            </span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* R2 */}
                      <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">
                        {entry.r2_kills}
                      </td>
                      <td className="px-2 py-4 text-center text-zinc-300">
                        {entry.r2_rank > 0 ? (
                          <span>
                            #{entry.r2_rank}
                            <span className="text-[10px] text-zinc-500 ml-1">
                              ({getPlacementPoints(entry.r2_rank)})
                            </span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* R3 */}
                      <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">
                        {entry.r3_kills}
                      </td>
                      <td className="px-2 py-4 text-center text-zinc-300">
                        {entry.r3_rank > 0 ? (
                          <span>
                            #{entry.r3_rank}
                            <span className="text-[10px] text-zinc-500 ml-1">
                              ({getPlacementPoints(entry.r3_rank)})
                            </span>
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* Totals */}
                      <td className="px-2 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40">
                        {entry.total_kills}
                      </td>
                      <td className="px-2 py-4 text-center text-zinc-300 font-medium">
                        {entry.total_placement}
                      </td>

                      {/* Final Points */}
                      <td
                        className={`px-4 py-4 font-orbitron font-bold text-right border-l border-zinc-900/40 text-base ${
                          rank === 1
                            ? "text-yellow-500 bg-yellow-500/[0.04]"
                            : "text-brand bg-brand/[0.02]"
                        }`}
                      >
                        {entry.total_points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards - Overall */}
          <div className="block sm:hidden space-y-4">
            {entries.map((entry, i) => {
              const rank = entry.rank ?? i + 1;
              const rankColor =
                rank === 1
                  ? "border-yellow-500/50 bg-yellow-500/10 text-yellow-400 shadow-[0_0_10px_rgba(234,179,8,0.15)]"
                  : rank === 2
                    ? "border-zinc-300/50 bg-zinc-300/10 text-zinc-200"
                    : rank === 3
                      ? "border-amber-600/50 bg-amber-600/10 text-amber-500"
                      : "border-zinc-800 bg-zinc-900/40 text-zinc-400";

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4 bgmi-metallic-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border font-orbitron font-bold text-xs ${rankColor}`}
                      >
                        {rank === 1 ? (
                          <Trophy className="h-3.5 w-3.5" />
                        ) : (
                          <span>#{rank}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.team?.logo_url ? (
                          <img
                            src={entry.team.logo_url}
                            alt={entry.team.team_name}
                            className="h-8 w-8 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 font-bold border border-zinc-700">
                            {entry.team?.team_name.slice(0, 2).toUpperCase() ??
                              "—"}
                          </div>
                        )}
                        <div>
                          <span className="font-bold text-white text-xs tracking-wide block line-clamp-1 max-w-[120px]">
                            {entry.team?.team_name ?? "—"}
                          </span>
                          <div className="text-[9px] text-zinc-500 font-mono">
                            ID: {entry.team?.registration_id}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold font-orbitron text-brand-hover">
                        {entry.total_points}
                      </div>
                      <div className="text-[8px] text-zinc-400 font-medium uppercase tracking-wider">
                        Total Points
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-zinc-900 pt-3 text-center">
                    <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                      <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
                        R1
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                        {entry.r1_rank > 0 ? `#${entry.r1_rank}` : "—"}
                      </div>
                      <div className="text-[9px] text-zinc-400 font-mono">
                        {entry.r1_kills} Finishes
                      </div>
                    </div>
                    <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                      <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
                        R2
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                        {entry.r2_rank > 0 ? `#${entry.r2_rank}` : "—"}
                      </div>
                      <div className="text-[9px] text-zinc-400 font-mono">
                        {entry.r2_kills} Finishes
                      </div>
                    </div>
                    <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                      <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
                        R3
                      </div>
                      <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                        {entry.r3_rank > 0 ? `#${entry.r3_rank}` : "—"}
                      </div>
                      <div className="text-[9px] text-zinc-400 font-mono">
                        {entry.r3_kills} Finishes
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between rounded bg-brand/5 border border-brand/10 px-3 py-1.5 text-[10px] text-zinc-400">
                    <div>
                      Total Finishes:{" "}
                      <span className="text-white font-bold font-mono">
                        {entry.total_kills}
                      </span>
                    </div>
                    <div>
                      Placement Pts:{" "}
                      <span className="text-white font-bold font-mono">
                        {entry.total_placement}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {/* Desktop Table - Specific Round */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/20 bgmi-metallic-card shadow-2xl">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/60 font-teko uppercase tracking-wider text-zinc-400 text-[15px]">
                <tr>
                  <th className="px-4 py-3.5 text-brand font-bold text-center w-16">
                    Rank
                  </th>
                  <th className="px-4 py-3.5 font-bold">Team</th>
                  <th className="px-4 py-3.5 text-center border-l border-zinc-900">
                    Finish Rank
                  </th>
                  <th className="px-4 py-3.5 text-center border-l border-zinc-900">
                    Placement Pts
                  </th>
                  <th className="px-4 py-3.5 text-center border-l border-zinc-900">
                    Finishes
                  </th>
                  <th className="px-4 py-3.5 text-brand text-right border-l border-zinc-900">
                    Round Points
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                {getRoundData(activeTab).map((row, i) => {
                  const rank = i + 1;
                  const rankBadge =
                    rank === 1 ? (
                      <div className="flex items-center justify-center gap-1 text-yellow-500 font-bold">
                        <Trophy className="h-4 w-4" /> 1
                      </div>
                    ) : rank === 2 ? (
                      <div className="flex items-center justify-center gap-1 text-zinc-300 font-bold">
                        <Medal className="h-4 w-4" /> 2
                      </div>
                    ) : rank === 3 ? (
                      <div className="flex items-center justify-center gap-1 text-amber-600 font-bold">
                        <Medal className="h-4 w-4" /> 3
                      </div>
                    ) : (
                      <span className="text-zinc-500 font-bold">#{rank}</span>
                    );

                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-zinc-900/50 transition-colors ${
                        rank === 1 ? "bg-yellow-500/[0.02]" : ""
                      } hover:bg-zinc-900/40`}
                    >
                      <td className="px-4 py-4 text-center font-orbitron font-bold">
                        {rankBadge}
                      </td>
                      <td className="px-4 py-4 font-sans font-bold text-zinc-200">
                        <div className="flex items-center gap-3">
                          {row.team?.logo_url ? (
                            <img
                              src={row.team.logo_url}
                              alt={row.team.team_name}
                              className={`h-7 w-7 rounded-full object-cover border ${
                                rank === 1
                                  ? "border-yellow-500/60"
                                  : "border-zinc-800"
                              } bg-zinc-900`}
                            />
                          ) : (
                            <div className="h-7 w-7 rounded-full bg-zinc-880 flex items-center justify-center text-[9px] text-zinc-400 font-bold border border-zinc-700">
                              {row.team?.team_name.slice(0, 2).toUpperCase() ??
                                "—"}
                            </div>
                          )}
                          <div>
                            <span className="tracking-wide text-sm">
                              {row.team?.team_name ?? "—"}
                            </span>
                            <span className="block text-[9px] text-zinc-500 font-mono font-normal">
                              ID: {row.team?.registration_id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center text-zinc-300 border-l border-zinc-900/40 font-semibold">
                        {row.rank > 0 ? formatRank(row.rank) : "—"}
                      </td>
                      <td className="px-4 py-4 text-center text-zinc-400 border-l border-zinc-900/40">
                        {row.placementPts}
                      </td>
                      <td className="px-4 py-4 text-center text-zinc-400 border-l border-zinc-900/40">
                        {row.kills}
                      </td>
                      <td
                        className={`px-4 py-4 font-orbitron font-bold text-right border-l border-zinc-900/40 text-base ${
                          rank === 1
                            ? "text-yellow-500 bg-yellow-500/[0.04]"
                            : "text-brand bg-brand/[0.02]"
                        }`}
                      >
                        {row.roundPoints}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards - Specific Round */}
          <div className="block sm:hidden space-y-4">
            {getRoundData(activeTab).map((row, i) => {
              const rank = i + 1;
              const rankColor =
                rank === 1
                  ? "border-yellow-500/50 bg-yellow-500/10 text-yellow-400"
                  : rank === 2
                    ? "border-zinc-300/50 bg-zinc-300/10 text-zinc-200"
                    : rank === 3
                      ? "border-amber-600/50 bg-amber-600/10 text-amber-500"
                      : "border-zinc-800 bg-zinc-900/40 text-zinc-400";

              return (
                <div
                  key={row.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4 bgmi-metallic-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border font-orbitron font-bold text-xs ${rankColor}`}
                      >
                        {rank === 1 ? (
                          <Trophy className="h-3.5 w-3.5" />
                        ) : (
                          <span>#{rank}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {row.team?.logo_url ? (
                          <img
                            src={row.team.logo_url}
                            alt={row.team.team_name}
                            className="h-8 w-8 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                          />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 font-bold border border-zinc-700">
                            {row.team?.team_name.slice(0, 2).toUpperCase() ??
                              "—"}
                          </div>
                        )}
                        <div>
                          <span className="font-bold text-white text-xs tracking-wide block line-clamp-1 max-w-[120px]">
                            {row.team?.team_name ?? "—"}
                          </span>
                          <div className="text-[9px] text-zinc-500 font-mono">
                            ID: {row.team?.registration_id}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold font-orbitron text-brand-hover">
                        {row.roundPoints}
                      </div>
                      <div className="text-[8px] text-zinc-400 font-medium uppercase tracking-wider">
                        Round Points
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded bg-zinc-900/30 border border-zinc-900/60 px-3 py-2 text-xs">
                    <div>
                      Placement Rank:{" "}
                      <span className="text-white font-bold font-mono">
                        {row.rank > 0 ? `#${row.rank}` : "—"}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-zinc-800" />
                    <div>
                      Place Points:{" "}
                      <span className="text-white font-bold font-mono">
                        {row.placementPts}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-zinc-800" />
                    <div>
                      Finishes:{" "}
                      <span className="text-white font-bold font-mono">
                        {row.kills}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
