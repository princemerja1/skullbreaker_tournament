import {
  Crosshair,
  Trophy,
  Flame,
  Award,
  Swords,
  MapPin,
} from "lucide-react";

export interface TeamGameplayStat {
  teamId: string;
  teamName: string;
  totalKills: number;
  totalPoints: number;
  matchesPlayed: number;
  avgPlacement: number;
  wwcdCount: number;
}

export interface PlayerGameplayStat {
  playerId: string;
  playerName: string;
  teamName: string;
  totalKills: number;
  damage: number;
}

interface TournamentGameplayCardProps {
  totalMatches: number;
  completedMatchesCount: number;
  totalKills: number;
  teamStats: TeamGameplayStat[];
  playerStats: PlayerGameplayStat[];
}

export function TournamentGameplayCard({
  totalMatches,
  completedMatchesCount,
  totalKills,
  teamStats,
  playerStats,
}: TournamentGameplayCardProps) {
  const avgKillsPerMatch =
    completedMatchesCount > 0 ? Math.round(totalKills / completedMatchesCount) : 0;

  const topTeams = [...teamStats]
    .sort((a, b) => b.totalPoints - a.totalPoints || a.avgPlacement - b.avgPlacement || b.totalKills - a.totalKills)
    .slice(0, 5);

  const topPlayers = [...playerStats]
    .sort((a, b) => b.totalKills - a.totalKills || b.damage - a.damage)
    .slice(0, 5);

  return (
    <div className="space-y-6 font-sans">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5 border border-zinc-800 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Total Frags / Kills
            </p>
            <h3 className="text-3xl font-black text-brand font-mono mt-1">{totalKills}</h3>
            <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
              ~{avgKillsPerMatch} kills per match round
            </p>
          </div>
          <div className="p-3 bg-brand/10 rounded-xl text-brand">
            <Crosshair className="h-6 w-6" />
          </div>
        </div>

        <div className="glass-card p-5 border border-zinc-800 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Match Progression
            </p>
            <h3 className="text-3xl font-black text-white font-mono mt-1">
              {completedMatchesCount} <span className="text-sm text-zinc-500 font-normal">/ {totalMatches} Rounds</span>
            </h3>
            <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
              {totalMatches - completedMatchesCount} matches scheduled
            </p>
          </div>
          <div className="p-3 bg-yellow-500/10 rounded-xl text-yellow-400">
            <Swords className="h-6 w-6" />
          </div>
        </div>

        <div className="glass-card p-5 border border-zinc-800 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Active Combatants
            </p>
            <h3 className="text-3xl font-black text-purple-300 font-mono mt-1">
              {playerStats.length}
            </h3>
            <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
              Across {teamStats.length} scoring teams
            </p>
          </div>
          <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
            <Award className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Leaderboards Grid (Top Squads + MVP Fraggers) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performing Squads */}
        <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
          <div className="p-4 bg-zinc-950/70 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Top Performing Squads
              </h4>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">Ranked by Points & Kills</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/40 text-[10px] uppercase font-mono text-zinc-400">
                  <th className="p-3 pl-4">Rank & Team</th>
                  <th className="p-3 text-center">WWCD</th>
                  <th className="p-3 text-center">Kills</th>
                  <th className="p-3 pr-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {topTeams.map((team, idx) => (
                  <tr key={team.teamId} className="hover:bg-zinc-900/30">
                    <td className="p-3 pl-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-5 w-5 rounded flex items-center justify-center font-mono font-bold text-[10px] ${
                            idx === 0
                              ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40"
                              : idx === 1
                              ? "bg-zinc-400/20 text-zinc-300 border border-zinc-500/40"
                              : idx === 2
                              ? "bg-amber-700/20 text-amber-500 border border-amber-600/40"
                              : "text-zinc-500 font-mono"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-white text-xs">{team.teamName}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center font-mono text-yellow-400 font-bold">
                      {team.wwcdCount > 0 ? `🍗 ${team.wwcdCount}` : "0"}
                    </td>
                    <td className="p-3 text-center font-mono text-brand font-bold">
                      {team.totalKills}
                    </td>
                    <td className="p-3 pr-4 text-right font-mono font-black text-emerald-400">
                      {team.totalPoints} pts
                    </td>
                  </tr>
                ))}

                {topTeams.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-zinc-500 font-mono text-xs">
                      No match scores recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MVP Players / Top Fraggers */}
        <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
          <div className="p-4 bg-zinc-950/70 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-brand" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                MVP Players • Top Fraggers
              </h4>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">Aggregated Player Kills</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/40 text-[10px] uppercase font-mono text-zinc-400">
                  <th className="p-3 pl-4">Rank & Player</th>
                  <th className="p-3">Team</th>
                  <th className="p-3 pr-4 text-right">Frags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {topPlayers.map((player, idx) => (
                  <tr key={player.playerId} className="hover:bg-zinc-900/30">
                    <td className="p-3 pl-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-5 w-5 rounded flex items-center justify-center font-mono font-bold text-[10px] ${
                            idx === 0
                              ? "bg-brand/20 text-brand border border-brand/40"
                              : "text-zinc-500 font-mono"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-white text-xs">{player.playerName}</span>
                      </div>
                    </td>
                    <td className="p-3 text-zinc-400 font-mono text-[11px]">
                      {player.teamName}
                    </td>
                    <td className="p-3 pr-4 text-right font-mono font-black text-brand">
                      {player.totalKills} Kills
                    </td>
                  </tr>
                ))}

                {topPlayers.length === 0 && (
                  <tr>
                    <td colSpan={3} className="p-6 text-center text-zinc-500 font-mono text-xs">
                      No player kill statistics submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
