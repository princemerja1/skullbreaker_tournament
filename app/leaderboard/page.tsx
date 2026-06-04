import { getLeaderboard, getSettings } from "@/lib/tournament";
import { formatRank, getPlacementPoints } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-brand">Tournament Leaderboard</h1>
        <p className="mt-2 text-zinc-400">
          Scores are automatically calculated based on the standard 16-Team Match Point System.
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/20">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900/50">
            <tr>
              <th className="px-4 py-3 font-semibold text-brand w-16">Rank</th>
              <th className="px-4 py-3 font-semibold text-brand">Team</th>
              <th className="px-4 py-3 font-semibold text-zinc-400 text-center border-l border-zinc-800/80" colSpan={2}>
                Round 1
                <span className="block text-[10px] text-zinc-500 font-normal mt-0.5">({settings.r1_map || "Erangel"})</span>
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-400 text-center border-l border-zinc-800/80" colSpan={2}>
                Round 2
                <span className="block text-[10px] text-zinc-500 font-normal mt-0.5">({settings.r2_map || "Miramar"})</span>
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-400 text-center border-l border-zinc-800/80" colSpan={2}>
                Round 3
                <span className="block text-[10px] text-zinc-500 font-normal mt-0.5">({settings.r3_map || "Sanhok"})</span>
              </th>
              <th className="px-4 py-3 font-semibold text-zinc-300 text-center border-l border-zinc-800/80" colSpan={2}>Total Stats</th>
              <th className="px-4 py-3 font-semibold text-brand text-right border-l border-zinc-800/80">Total Points</th>
            </tr>
            <tr className="border-b border-zinc-800 bg-zinc-900/30 text-[11px] text-zinc-500">
              <th></th>
              <th></th>
              <th className="px-2 py-1.5 text-center border-l border-zinc-800/80">Kills</th>
              <th className="px-2 py-1.5 text-center">Rank</th>
              <th className="px-2 py-1.5 text-center border-l border-zinc-800/80">Kills</th>
              <th className="px-2 py-1.5 text-center">Rank</th>
              <th className="px-2 py-1.5 text-center border-l border-zinc-800/80">Kills</th>
              <th className="px-2 py-1.5 text-center">Rank</th>
              <th className="px-2 py-1.5 text-center border-l border-zinc-800/80">Kills</th>
              <th className="px-2 py-1.5 text-center">Place Pts</th>
              <th className="px-4 py-1.5 text-right border-l border-zinc-800/80"></th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-zinc-500">
                  Scores will appear after matches are played.
                </td>
              </tr>
            ) : (
              entries.map((entry, i) => (
                <tr
                  key={entry.id}
                  className="border-b border-zinc-800/50 hover:bg-zinc-900/20"
                >
                  <td className="px-4 py-3 font-bold text-zinc-300">
                    #{entry.rank ?? i + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    <div className="flex items-center gap-2">
                      {entry.team?.logo_url ? (
                        <img
                          src={entry.team.logo_url}
                          alt={entry.team.team_name}
                          className="h-6 w-6 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                        />
                      ) : null}
                      <span>{entry.team?.team_name ?? "—"}</span>
                    </div>
                  </td>

                  {/* R1 */}
                  <td className="px-2 py-3 text-center text-zinc-400 border-l border-zinc-800/50">{entry.r1_kills}</td>
                  <td className="px-2 py-3 text-center text-zinc-300">
                    {entry.r1_rank > 0 ? (
                      <span>
                        {formatRank(entry.r1_rank)}
                        <span className="text-[10px] text-zinc-500 ml-1">
                          ({getPlacementPoints(entry.r1_rank)})
                        </span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* R2 */}
                  <td className="px-2 py-3 text-center text-zinc-400 border-l border-zinc-800/50">{entry.r2_kills}</td>
                  <td className="px-2 py-3 text-center text-zinc-300">
                    {entry.r2_rank > 0 ? (
                      <span>
                        {formatRank(entry.r2_rank)}
                        <span className="text-[10px] text-zinc-500 ml-1">
                          ({getPlacementPoints(entry.r2_rank)})
                        </span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* R3 */}
                  <td className="px-2 py-3 text-center text-zinc-400 border-l border-zinc-800/50">{entry.r3_kills}</td>
                  <td className="px-2 py-3 text-center text-zinc-300">
                    {entry.r3_rank > 0 ? (
                      <span>
                        {formatRank(entry.r3_rank)}
                        <span className="text-[10px] text-zinc-500 ml-1">
                          ({getPlacementPoints(entry.r3_rank)})
                        </span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  {/* Totals */}
                  <td className="px-2 py-3 text-center text-zinc-300 font-medium border-l border-zinc-800/50">{entry.total_kills}</td>
                  <td className="px-2 py-3 text-center text-zinc-300 font-medium">{entry.total_placement}</td>

                  {/* Final Points */}
                  <td className="px-4 py-3 font-bold text-brand text-right border-l border-zinc-800/50 bg-brand/5">
                    {entry.total_points}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
