"use client";

import { useState, useMemo } from "react";
import { Trophy, ShieldAlert, Sparkles, Filter } from "lucide-react";

type Team = {
  id: string;
  team_name: string;
  logo_url: string;
  registration_id: string;
};

type Match = {
  id: string;
  round_name: string;
  map_name: string;
  status: string;
};

type MatchResult = {
  id: string;
  match_id: string;
  team_id: string;
  kills: number;
  placement: number;
  points: number; // calculated points from backend
};

export function LeaderboardView({
  tournament,
  teams,
  matches,
  matchResults
}: {
  tournament: any;
  teams: Team[];
  matches: Match[];
  matchResults: MatchResult[];
}) {
  const [selectedRound, setSelectedRound] = useState<string>("Overall");

  const rounds = useMemo(() => {
    const uniqueRounds = new Set(matches.map(m => m.round_name));
    return ["Overall", ...Array.from(uniqueRounds)];
  }, [matches]);

  const leaderboard = useMemo(() => {
    const teamStats = new Map();
    teams.forEach(team => {
      teamStats.set(team.id, {
        ...team,
        total_kills: 0,
        total_placement: 0,
        total_points: 0,
        matches_played: 0,
        round_results: {} as Record<string, { placement: number, kills: number, points: number }>
      });
    });

    const filteredMatches = selectedRound === "Overall" 
      ? matches 
      : matches.filter(m => m.round_name === selectedRound);

    const filteredMatchIds = new Set(filteredMatches.map(m => m.id));

    matchResults.forEach(result => {
      if (!filteredMatchIds.has(result.match_id)) return;
      
      const match = matches.find(m => m.id === result.match_id);
      if (!match) return;

      const team = teamStats.get(result.team_id);
      if (team) {
        team.total_kills += result.kills;
        team.total_placement += result.placement; // This is raw placement sum, not used for scoring here since we have direct points
        team.total_points += result.points;
        team.matches_played += 1;
        team.round_results[match.round_name] = {
          placement: result.placement,
          kills: result.kills,
          points: result.points
        };
      }
    });

    return Array.from(teamStats.values())
      .filter(team => team.matches_played > 0 || selectedRound === "Overall")
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        return b.total_kills - a.total_kills; // Tie-breaker by kills
      });
  }, [teams, matches, matchResults, selectedRound]);

  if (tournament.status !== 'ongoing' && tournament.status !== 'completed') {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
        <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
          Tournament Not Started
        </h3>
        <p className="text-sm font-sans text-zinc-500 mt-2">
          The leaderboard will go live once the tournament begins and matches are played.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {rounds.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8 bg-zinc-900/30 p-2 rounded-xl border border-zinc-800/50">
          <div className="flex items-center gap-2 text-zinc-500 px-3 uppercase tracking-widest text-xs font-bold mr-2">
            <Filter className="h-4 w-4" /> Filter by Round
          </div>
          {rounds.map(round => (
            <button
              key={round}
              onClick={() => setSelectedRound(round)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                selectedRound === round 
                  ? "bg-brand text-white shadow-[0_0_15px_rgba(255,70,85,0.4)]" 
                  : "bg-zinc-900/50 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800"
              }`}
            >
              {round}
            </button>
          ))}
        </div>
      )}

      {leaderboard.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
          <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
            No Data Available
          </h3>
          <p className="text-sm font-sans text-zinc-500 mt-2">
            Scores for {selectedRound} will appear after the match is completed.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/40 glass-card">
          <table className="w-full min-w-[700px] text-left">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-sm font-bold">
              <tr>
                <th className="px-6 py-4 text-brand text-center w-20">Rank</th>
                <th className="px-6 py-4">Team</th>
                {selectedRound === "Overall" ? (
                  <>
                    {rounds.filter(r => r !== "Overall").map(roundName => (
                      <th key={roundName} className="px-6 py-4 text-center border-l border-zinc-900/50 whitespace-nowrap">
                        {roundName}
                      </th>
                    ))}
                  </>
                ) : (
                  <>
                    <th className="px-6 py-4 text-center border-l border-zinc-900/50">Position</th>
                    <th className="px-6 py-4 text-center border-l border-zinc-900/50">Kills</th>
                  </>
                )}
                <th className="px-6 py-4 text-brand text-right border-l border-zinc-900/50 text-base">Total Pts</th>
              </tr>
            </thead>
            <tbody className="font-mono text-sm">
              {leaderboard.map((entry, index) => {
                const rank = index + 1;
                return (
                  <tr key={entry.id} className={`border-b border-zinc-900/50 transition-colors hover:bg-zinc-900/40 ${rank === 1 ? 'bg-yellow-500/[0.02]' : ''}`}>
                    <td className="px-6 py-4 text-center font-bold">
                      {rank === 1 ? <Trophy className="h-5 w-5 text-yellow-500 mx-auto" /> : `#${rank}`}
                    </td>
                    <td className="px-6 py-4 font-sans font-bold text-zinc-200">
                      <div className="flex items-center gap-3">
                        {entry.logo_url ? (
                          <img src={entry.logo_url} alt={entry.team_name} className="h-8 w-8 rounded-full border border-zinc-800 object-cover bg-zinc-900" />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs text-zinc-400 font-bold border border-zinc-700">
                            {entry.team_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <span className="tracking-wide text-base block">{entry.team_name}</span>
                          <span className="text-[10px] text-zinc-500 font-mono block">ID: {entry.registration_id}</span>
                        </div>
                      </div>
                    </td>
                    
                    {selectedRound === "Overall" ? (
                      <>
                        {rounds.filter(r => r !== "Overall").map(roundName => {
                          const res = entry.round_results[roundName];
                          return (
                            <td key={roundName} className="px-6 py-4 text-center text-zinc-400 border-l border-zinc-900/40 whitespace-nowrap">
                              {res ? (
                                <span>#{res.placement} <span className="text-zinc-700 mx-1">|</span> {res.kills} Kills</span>
                              ) : (
                                <span className="text-zinc-700">-</span>
                              )}
                            </td>
                          );
                        })}
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40">
                          {entry.round_results[selectedRound] ? `#${entry.round_results[selectedRound].placement}` : '-'}
                        </td>
                        <td className="px-6 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40">
                          {entry.round_results[selectedRound] ? entry.round_results[selectedRound].kills : '-'}
                        </td>
                      </>
                    )}

                    <td className={`px-6 py-4 font-bold text-right border-l border-zinc-900/40 text-lg ${rank === 1 ? 'text-yellow-500 bg-yellow-500/[0.05]' : 'text-brand bg-brand/[0.02]'}`}>
                      {entry.total_points}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
