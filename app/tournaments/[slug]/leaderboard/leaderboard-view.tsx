"use client";

import { useState, useMemo } from "react";
import { Trophy, ShieldAlert, Sparkles, Filter } from "lucide-react";

type Team = {
  id: string;
  team_name: string;
  logo_url: string;
  registration_id: string;
  is_disqualified?: boolean;
  disqualification_reason?: string;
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
  points: number;
  penalty_points?: number;
  penalty_reason?: string | null;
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
        total_penalties: 0,
        matches_played: 0,
        round_results: {} as Record<string, { placement: number, kills: number, points: number, penalty_points?: number, penalty_reason?: string | null }>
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
        team.total_placement += result.placement;
        team.total_points += result.points;
        team.total_penalties += (result.penalty_points || 0);
        team.matches_played += 1;
        team.round_results[match.round_name] = {
          placement: result.placement,
          kills: result.kills,
          points: result.points,
          penalty_points: result.penalty_points || 0,
          penalty_reason: result.penalty_reason || null
        };
      }
    });

    return Array.from(teamStats.values())
      .filter(team => team.matches_played > 0 || selectedRound === "Overall")
      .sort((a, b) => {
        // Disqualified teams placed at bottom
        if (a.is_disqualified && !b.is_disqualified) return 1;
        if (!a.is_disqualified && b.is_disqualified) return -1;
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
        <div className="space-y-4">
          {/* Mobile List View (rendered on mobile screens only) */}
          <div className="block md:hidden space-y-4">
            {leaderboard.map((entry, index) => {
              const rank = index + 1;
              return (
                <div 
                  key={entry.id} 
                  className={`border rounded-xl relative overflow-hidden bg-gradient-to-r p-5 shadow-lg transition-all ${
                    rank === 1 ? 'border-yellow-500/40 from-yellow-500/[0.04] to-zinc-950/90 shadow-yellow-500/[0.02]' : 
                    rank === 2 ? 'border-zinc-500/30 from-zinc-500/[0.02] to-zinc-950/90' :
                    rank === 3 ? 'border-amber-600/30 from-amber-600/[0.02] to-zinc-950/90' :
                    'border-zinc-800/80 from-zinc-900/40 to-zinc-950/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {/* Stylized Rank Badge */}
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center font-bold text-base shadow-inner ${
                        rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-black shadow-yellow-300/50' :
                        rank === 2 ? 'bg-gradient-to-br from-zinc-400 to-zinc-600 text-black shadow-zinc-300/50' :
                        rank === 3 ? 'bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-amber-500/50' :
                        'bg-zinc-900 border border-zinc-800 text-zinc-400'
                      }`}>
                        {rank === 1 ? <Trophy className="h-5 w-5" /> : `${rank}`}
                      </div>
                      
                      {entry.logo_url ? (
                        <img src={entry.logo_url} alt={entry.team_name} className="h-11 w-11 rounded-full border border-zinc-800 object-cover bg-zinc-900 shadow-md" />
                      ) : (
                        <div className="h-11 w-11 rounded-full bg-zinc-800 flex items-center justify-center text-sm text-zinc-400 font-bold border border-zinc-700 shadow-md">
                          {entry.team_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      
                      <div>
                        <h4 className="font-extrabold text-white text-base tracking-wide uppercase">{entry.team_name}</h4>
                        <p className="text-[10px] text-zinc-500 font-mono tracking-wider">ID: {entry.registration_id}</p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">Total Pts</p>
                      <p className={`text-2xl font-black font-mono tracking-tight leading-none ${rank === 1 ? 'text-yellow-500' : 'text-brand'}`}>
                        {entry.total_points}
                      </p>
                      {!!entry.total_penalties && entry.total_penalties > 0 && (
                        <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider mt-1 font-sans" title={entry.penalty_reasons?.join(", ") || "Total penalty points deducted"}>
                          -{entry.total_penalties} Penalty {entry.penalty_reasons?.length ? `(${entry.penalty_reasons.join(", ")})` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Details / Stats breakdown */}
                  <div className="mt-4 pt-4 border-t border-zinc-900/80">
                    {selectedRound === "Overall" ? (
                      <div className="space-y-2">
                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-extrabold font-sans">Round Breakdown</p>
                        <div className="flex gap-2 overflow-x-auto pb-1.5 mt-1 scrollbar-none">
                          {rounds.filter(r => r !== "Overall").map(roundName => {
                            const res = entry.round_results[roundName];
                            return (
                              <div key={roundName} className="flex-shrink-0 px-3 py-2 bg-zinc-950/80 border border-zinc-900 rounded-lg min-w-[110px] text-center shadow-inner">
                                <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-1 tracking-wider">{roundName}</span>
                                {res ? (
                                  <div className="space-y-0.5 font-mono">
                                    <span className="text-yellow-500 font-extrabold text-xs block">#{res.placement} Place</span>
                                    <span className="text-zinc-300 text-[11px] block">{res.kills} Kills</span>
                                    {!!res.penalty_points && res.penalty_points > 0 && (
                                      <span className="text-[9px] text-red-400 font-bold block font-sans mt-0.5">
                                        -{res.penalty_points} Pts {res.penalty_reason ? `(${res.penalty_reason})` : ''}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-zinc-700 text-xs font-bold block py-1">-</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 font-mono text-center">
                        <div className="px-3 py-2 bg-zinc-950/60 rounded-lg border border-zinc-900/80 shadow-inner">
                          <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-0.5 tracking-wider">Placement</span>
                          <span className="text-yellow-500 font-extrabold text-sm">
                            {entry.round_results[selectedRound] ? `#${entry.round_results[selectedRound].placement}` : '-'}
                          </span>
                        </div>
                        <div className="px-3 py-2 bg-zinc-950/60 rounded-lg border border-zinc-900/80 shadow-inner">
                          <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-0.5 tracking-wider">Kills</span>
                          <span className="text-brand font-extrabold text-sm">
                            {entry.round_results[selectedRound] ? entry.round_results[selectedRound].kills : '-'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View (rendered on tablet and desktop screens only) */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/40 glass-card">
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
                    <tr key={entry.id} className={`border-b border-zinc-900/50 transition-colors hover:bg-zinc-900/40 ${entry.is_disqualified ? 'bg-red-950/20' : rank === 1 ? 'bg-yellow-500/[0.02]' : ''}`}>
                      <td className="px-6 py-4 text-center font-bold">
                        {entry.is_disqualified ? (
                          <span className="text-red-400 font-extrabold text-xs">DQ</span>
                        ) : rank === 1 ? (
                          <Trophy className="h-5 w-5 text-yellow-500 mx-auto" />
                        ) : (
                          `#${rank}`
                        )}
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
                            <div className="flex items-center gap-2">
                              <span className={`tracking-wide text-base block ${entry.is_disqualified ? 'line-through text-zinc-500' : ''}`}>
                                {entry.team_name}
                              </span>
                              {entry.is_disqualified && (
                                <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase" title={entry.disqualification_reason || "Disqualified"}>
                                  DQ
                                </span>
                              )}
                            </div>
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
                                  <div className="flex flex-col items-center">
                                    <span>#{res.placement} <span className="text-zinc-700 mx-1">|</span> {res.kills} Kills</span>
                                    {!!res.penalty_points && res.penalty_points > 0 && (
                                      <span className="text-[10px] text-red-400 font-bold bg-red-950/80 border border-red-900/50 px-2 py-0.5 rounded mt-1 font-sans" title={res.penalty_reason || "Penalty"}>
                                        -{res.penalty_points} Penalty {res.penalty_reason ? `(${res.penalty_reason})` : ''}
                                      </span>
                                    )}
                                  </div>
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
                            {entry.round_results[selectedRound] ? (
                              <div className="flex flex-col items-center">
                                <span>{entry.round_results[selectedRound].kills}</span>
                                {!!entry.round_results[selectedRound].penalty_points && entry.round_results[selectedRound].penalty_points! > 0 && (
                                  <span className="text-[10px] text-red-400 font-bold bg-red-950/80 border border-red-900/50 px-2 py-0.5 rounded mt-1 font-sans">
                                    -{entry.round_results[selectedRound].penalty_points} Penalty {entry.round_results[selectedRound].penalty_reason ? `(${entry.round_results[selectedRound].penalty_reason})` : ''}
                                  </span>
                                )}
                              </div>
                            ) : '-'}
                          </td>
                        </>
                      )}

                      <td className={`px-6 py-4 font-bold text-right border-l border-zinc-900/40 text-lg ${rank === 1 ? 'text-yellow-500 bg-yellow-500/[0.05]' : 'text-brand bg-brand/[0.02]'}`}>
                        <div>{entry.total_points}</div>
                        {!!entry.total_penalties && entry.total_penalties > 0 && (
                          <div className="text-[10px] text-red-400 font-bold uppercase tracking-wider mt-1 font-sans" title={entry.penalty_reasons?.join(", ") || "Penalty Points Deducted"}>
                            -{entry.total_penalties} Penalty {entry.penalty_reasons?.length ? `(${entry.penalty_reasons.join(", ")})` : ''}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
