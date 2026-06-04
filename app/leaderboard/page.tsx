import { getLeaderboard } from "@/lib/tournament";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const entries = await getLeaderboard();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-brand">Leaderboard</h1>
        <p className="mt-2 text-zinc-400">Sorted by total points (kills + placement)</p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900/80">
            <tr>
              <th className="px-4 py-3 font-semibold text-brand">Rank</th>
              <th className="px-4 py-3 font-semibold text-brand">Team</th>
              <th className="px-4 py-3 font-semibold text-brand">Kills</th>
              <th className="px-4 py-3 font-semibold text-brand">Placement Pts</th>
              <th className="px-4 py-3 font-semibold text-brand">Total</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  Scores will appear after matches are played.
                </td>
              </tr>
            ) : (
              entries.map((entry, i) => (
                <tr
                  key={entry.id}
                  className="border-b border-zinc-800/50 hover:bg-zinc-900/50"
                >
                  <td className="px-4 py-3 font-bold text-zinc-300">
                    {entry.rank ?? i + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    {entry.team?.team_name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{entry.kills}</td>
                  <td className="px-4 py-3 text-zinc-400">{entry.placement_points}</td>
                  <td className="px-4 py-3 font-semibold text-brand">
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
