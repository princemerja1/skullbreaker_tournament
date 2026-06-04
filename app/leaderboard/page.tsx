import { getLeaderboard, getSettings } from "@/lib/tournament";
import { formatRank, getPlacementPoints } from "@/lib/utils";
import { Trophy, Medal, ShieldAlert, Target, Sparkles, Skull } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 relative overflow-hidden">
      {/* Background Graphic Elements */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Page Header */}
      <div className="mb-10 text-center relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-3 animate-pulse-glow">
          <Sparkles className="h-3.5 w-3.5" />
          Live Standings
        </div>
        <h1 className="text-4xl sm:text-6xl font-teko uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-500 to-yellow-500 leading-none">
          Tournament Leaderboard
        </h1>
        <p className="mt-2 text-zinc-400 max-w-xl mx-auto text-xs sm:text-sm">
          Scores are automatically calculated based on the standard 16-Team Match Point System.
        </p>
        <div className="mt-4 flex items-center justify-center gap-6 text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest border-t border-b border-zinc-900 py-3 mt-6 max-w-lg mx-auto">
          <div className="flex items-center gap-1.5">
            <Skull className="h-3.5 w-3.5 text-brand" />
            1 Kill = 1 Point
          </div>
          <div className="w-1.5 h-1.5 bg-zinc-800 rounded-full" />
          <div className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-yellow-500" />
            Match Point System
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="relative z-10">
        {entries.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/20 p-12 text-center">
            <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider font-orbitron">No Data Available</h3>
            <p className="text-xs text-zinc-500 mt-1">Scores will appear after matches are played.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View (Hidden on mobile) */}
            <div className="hidden sm:block overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/20 bgmi-metallic-card shadow-2xl">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-900/60 font-teko uppercase tracking-wider text-zinc-400 text-[15px]">
                  <tr>
                    <th className="px-4 py-3.5 text-brand font-bold text-center w-16">Rank</th>
                    <th className="px-4 py-3.5 font-bold">Team</th>
                    <th className="px-4 py-3.5 text-center border-l border-zinc-900" colSpan={2}>
                      Round 1
                      <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">({settings.r1_map || "Erangel"})</span>
                    </th>
                    <th className="px-4 py-3.5 text-center border-l border-zinc-900" colSpan={2}>
                      Round 2
                      <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">({settings.r2_map || "Miramar"})</span>
                    </th>
                    <th className="px-4 py-3.5 text-center border-l border-zinc-900" colSpan={2}>
                      Round 3
                      <span className="block text-[10px] text-zinc-500 font-mono font-normal tracking-normal mt-0.5">({settings.r3_map || "Sanhok"})</span>
                    </th>
                    <th className="px-4 py-3.5 text-zinc-300 text-center border-l border-zinc-900" colSpan={2}>Total Stats</th>
                    <th className="px-4 py-3.5 text-brand text-right border-l border-zinc-900">Total Points</th>
                  </tr>
                  <tr className="border-b border-zinc-900 bg-zinc-900/30 text-[10px] font-mono text-zinc-500">
                    <th></th>
                    <th></th>
                    <th className="px-2 py-2 text-center border-l border-zinc-900">Kills</th>
                    <th className="px-2 py-2 text-center">Rank</th>
                    <th className="px-2 py-2 text-center border-l border-zinc-900">Kills</th>
                    <th className="px-2 py-2 text-center">Rank</th>
                    <th className="px-2 py-2 text-center border-l border-zinc-900">Kills</th>
                    <th className="px-2 py-2 text-center">Rank</th>
                    <th className="px-2 py-2 text-center border-l border-zinc-900">Kills</th>
                    <th className="px-2 py-2 text-center">Place</th>
                    <th className="px-4 py-2 text-right border-l border-zinc-900"></th>
                  </tr>
                </thead>
                <tbody className="font-mono text-xs">
                  {entries.map((entry, i) => {
                    const rank = entry.rank ?? i + 1;
                    const isTop3 = rank <= 3;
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
                              <div className="h-7 w-7 rounded-full bg-zinc-800 flex items-center justify-center text-[9px] text-zinc-400 font-bold border border-zinc-700">
                                {entry.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                              </div>
                            )}
                            <div>
                              <span className="tracking-wide text-sm">{entry.team?.team_name ?? "—"}</span>
                              <span className="block text-[9px] text-zinc-500 font-mono font-normal">ID: {entry.team?.registration_id}</span>
                            </div>
                          </div>
                        </td>

                        {/* R1 */}
                        <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">{entry.r1_kills}</td>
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
                        <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">{entry.r2_kills}</td>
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
                        <td className="px-2 py-4 text-center text-zinc-400 border-l border-zinc-900/40">{entry.r3_kills}</td>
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
                        <td className="px-2 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40">{entry.total_kills}</td>
                        <td className="px-2 py-4 text-center text-zinc-300 font-medium">{entry.total_placement}</td>

                        {/* Final Points */}
                        <td className={`px-4 py-4 font-orbitron font-bold text-right border-l border-zinc-900/40 text-base ${
                          rank === 1 ? "text-yellow-500 bg-yellow-500/[0.04]" : "text-brand bg-brand/[0.02]"
                        }`}>
                          {entry.total_points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card-Based Scorecard View (Hidden on larger screens) */}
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
                    className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4 transition-all duration-300 hover:border-brand/40 bgmi-metallic-card"
                  >
                    {/* Header: Rank, Team Name, Points */}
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
                              {entry.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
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

                    {/* Round-by-Round Breakdown */}
                    <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-zinc-900 pt-3 text-center">
                      <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                        <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">R1 ({settings.r1_map || "Erangel"})</div>
                        <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                          {entry.r1_rank > 0 ? `#${entry.r1_rank}` : "—"}
                        </div>
                        <div className="text-[9px] text-zinc-400 font-mono">{entry.r1_kills} Kills</div>
                      </div>
                      <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                        <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">R2 ({settings.r2_map || "Miramar"})</div>
                        <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                          {entry.r2_rank > 0 ? `#${entry.r2_rank}` : "—"}
                        </div>
                        <div className="text-[9px] text-zinc-400 font-mono">{entry.r2_kills} Kills</div>
                      </div>
                      <div className="rounded bg-zinc-900/30 p-1.5 border border-zinc-900/60">
                        <div className="text-[8px] text-zinc-500 font-bold uppercase tracking-wider">R3 ({settings.r3_map || "Sanhok"})</div>
                        <div className="mt-0.5 text-xs text-zinc-300 font-mono font-semibold">
                          {entry.r3_rank > 0 ? `#${entry.r3_rank}` : "—"}
                        </div>
                        <div className="text-[9px] text-zinc-400 font-mono">{entry.r3_kills} Kills</div>
                      </div>
                    </div>

                    {/* Totals Sub-strip */}
                    <div className="mt-2.5 flex items-center justify-between rounded bg-brand/5 border border-brand/10 px-3 py-1.5 text-[10px] text-zinc-400">
                      <div>
                        Total Kills: <span className="text-white font-bold font-mono">{entry.total_kills}</span>
                      </div>
                      <div>
                        Placement Pts: <span className="text-white font-bold font-mono">{entry.total_placement}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
