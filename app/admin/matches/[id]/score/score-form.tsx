"use client";

import { useState, useMemo, useEffect, useTransition, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, User, Play, CheckCircle, Search, X } from "lucide-react";
import { bulkSubmitMatchScores, updateMatchStatus } from "@/app/actions/v2-admin";
import { createBrowserClient } from "@/lib/supabase/client";
import { updateTournamentPointSystem } from "@/app/overlay/overlay-actions";

type Team = { id: string; team_name: string; room_slot?: number };
type Player = { id: string; player_name: string; tournament_team_id: string };

export function ScoreForm({
  matchId,
  matchStatus,
  pointSystem,
  tournamentSlug,
  teams,
  players,
  initialTeamResults,
  initialPlayerResults
}: {
  matchId: string;
  matchStatus: string;
  pointSystem: any;
  tournamentSlug: string;
  teams: Team[];
  players: Player[];
  initialTeamResults: any[];
  initialPlayerResults: any[];
}) {
  // state structure: { teamId: { placement: number, playerKills: { playerId: number } } }
  const [scores, setScores] = useState<Record<string, { placement: number | "", playerKills: Record<string, number> }>>({});
  const [alivePlayers, setAlivePlayers] = useState<Record<string, boolean>>(
    pointSystem?.alive_players || {}
  );
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      const slotA = a.room_slot ?? 999;
      const slotB = b.room_slot ?? 999;
      if (slotA !== slotB) return slotA - slotB;
      return a.team_name.localeCompare(b.team_name);
    });
  }, [teams]);

  const matchingTeamsCount = useMemo(() => {
    if (!searchQuery.trim()) return sortedTeams.length;
    const query = searchQuery.toLowerCase();
    return sortedTeams.filter(team => {
      if (team.team_name.toLowerCase().includes(query)) return true;
      const teamPlayers = players.filter(p => p.tournament_team_id === team.id);
      return teamPlayers.some(p => p.player_name.toLowerCase().includes(query));
    }).length;
  }, [sortedTeams, players, searchQuery]);

  useEffect(() => {
    if (hasLoadedInitial.current) return;

    const initialState: Record<string, { placement: number | "", playerKills: Record<string, number> }> = {};
    
    initialTeamResults.forEach(tr => {
      initialState[tr.team_id] = {
        placement: tr.placement || "",
        playerKills: {}
      };
    });

    initialPlayerResults.forEach(pr => {
      if (!initialState[pr.team_id]) {
        initialState[pr.team_id] = { placement: "", playerKills: {} };
      }
      initialState[pr.team_id].playerKills[pr.player_id] = pr.kills || 0;
    });

    setScores(initialState);
    
    // Set hasLoadedInitial to true after state has settled
    const timer = setTimeout(() => {
      hasLoadedInitial.current = true;
    }, 200);
    return () => clearTimeout(timer);
  }, [initialTeamResults, initialPlayerResults]);

  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const hasLoadedInitial = useRef(false);

  const performAutosave = async () => {
    setAutosaveStatus("saving");
    try {
      const formData = new FormData();
      formData.append("match_id", matchId);
      formData.append("team_ids", sortedTeams.map(t => t.id).join(","));

      sortedTeams.forEach(team => {
        const teamData = scores[team.id];
        if (teamData) {
          formData.append(`placement_${team.id}`, (teamData.placement || "").toString());
          
          const stats = calculateTeamStats(team.id);
          formData.append(`kills_${team.id}`, stats.totalKills.toString());
          formData.append(`points_${team.id}`, stats.points.toString());

          Object.entries(teamData.playerKills || {}).forEach(([pId, kills]) => {
            formData.append(`player_kill_${team.id}_${pId}`, kills.toString());
          });
        }
      });

      await bulkSubmitMatchScores(formData);

      // Trigger overlay update instantly without waiting for postgres replication
      if (broadcastChannel) {
        broadcastChannel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { timestamp: Date.now() }
        });
      }

      setAutosaveStatus("saved");
      setTimeout(() => {
        setAutosaveStatus(prev => prev === "saved" ? "idle" : prev);
      }, 2000);
    } catch (err) {
      console.error("Autosave failed:", err);
      setAutosaveStatus("error");
    }
  };

  useEffect(() => {
    if (!hasLoadedInitial.current || Object.keys(scores).length === 0) return;

    const timer = setTimeout(() => {
      performAutosave();
    }, 800); // 800ms debounce

    return () => clearTimeout(timer);
  }, [scores]);

  useEffect(() => {
    if (pointSystem?.alive_players) {
      setAlivePlayers(pointSystem.alive_players);
    }
  }, [pointSystem]);

  const handleTogglePlayerAlive = (playerId: string, makeAlive: boolean) => {
    const updatedAlive = { ...alivePlayers, [playerId]: makeAlive };
    setAlivePlayers(updatedAlive);

    // Broadcast update_data instantly to OBS overlays
    if (broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = { 
        ...(pointSystem || {}), 
        alive_players: updatedAlive 
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const handleToggleTeamAlive = (teamId: string, makeAlive: boolean) => {
    const teamPlayers = players.filter(p => p.tournament_team_id === teamId);
    if (teamPlayers.length === 0) return;

    const updatedAlive = { ...alivePlayers };
    teamPlayers.forEach(p => {
      updatedAlive[p.id] = makeAlive;
    });
    setAlivePlayers(updatedAlive);

    // Broadcast update_data instantly to OBS overlays
    if (broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = { 
        ...(pointSystem || {}), 
        alive_players: updatedAlive 
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const handlePlacementChange = (teamId: string, val: string) => {
    setScores(prev => ({
      ...prev,
      [teamId]: {
        ...prev[teamId],
        placement: val === "" ? "" : parseInt(val) || 0,
        playerKills: prev[teamId]?.playerKills || {}
      }
    }));
  };

  const handleKillChange = (teamId: string, playerId: string, val: string) => {
    // Prevent updating kills if the player is marked as dead
    if (alivePlayers[playerId] === false) return;

    setScores(prev => ({
      ...prev,
      [teamId]: {
        ...prev[teamId],
        placement: prev[teamId]?.placement ?? "",
        playerKills: {
          ...(prev[teamId]?.playerKills || {}),
          [playerId]: val === "" ? 0 : parseInt(val) || 0
        }
      }
    }));
  };

  const calculateTeamStats = (teamId: string) => {
    const teamData = scores[teamId];
    if (!teamData) return { totalKills: 0, points: 0 };

    const totalKills = Object.values(teamData.playerKills || {}).reduce((sum, kills) => sum + (kills || 0), 0);
    let points = 0;
    
    if (pointSystem) {
      const killPoints = (pointSystem.kill_points || 1) * totalKills;
      const placePoints = teamData.placement ? (pointSystem.placement?.[teamData.placement.toString()] || 0) : 0;
      points = killPoints + placePoints;
    }

    return { totalKills, points };
  };

  const [toastMsg, setToastMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [broadcastChannel, setBroadcastChannel] = useState<any>(null);

  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe();
    setBroadcastChannel(channel);

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const onSubmitAction = async (formData: FormData) => {
    setIsSaving(true);
    try {
      await bulkSubmitMatchScores(formData);
      
      // Trigger overlay update instantly without waiting for postgres replication
      if (broadcastChannel) {
        broadcastChannel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { timestamp: Date.now() }
        });
      }

      setToastMsg("✅ Scores saved successfully!");
    } catch (e) {
      setToastMsg("❌ Error saving scores!");
    } finally {
      setIsSaving(false);
      setTimeout(() => setToastMsg(""), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-4 right-4 bg-zinc-900 border border-zinc-700 text-white px-4 py-3 rounded shadow-lg flex items-center gap-3 z-50 animate-in fade-in slide-in-from-bottom-4">
          <span className="font-bold text-sm tracking-wide">{toastMsg}</span>
        </div>
      )}

      {/* Match Status Controls */}
      <div className="glass-card p-6 border border-zinc-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-1">Match Status</h3>
          <span className={`px-3 py-1 text-xs font-bold uppercase tracking-widest rounded border ${
            matchStatus === 'completed' ? 'bg-zinc-800 text-zinc-400 border-zinc-700' :
            matchStatus === 'active' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' :
            'bg-brand/10 text-brand border-brand/30'
          }`}>
            {matchStatus}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {matchStatus === 'pending' && (
            <form action={updateMatchStatus}>
              <input type="hidden" name="id" value={matchId} />
              <input type="hidden" name="status" value="active" />
              <Button type="submit" className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold uppercase tracking-widest text-xs h-9">
                <Play className="h-3 w-3 mr-2" /> Start Match
              </Button>
            </form>
          )}
          {matchStatus === 'active' && (
            <form action={updateMatchStatus}>
              <input type="hidden" name="id" value={matchId} />
              <input type="hidden" name="status" value="completed" />
              <Button type="submit" className="bg-green-500 hover:bg-green-600 text-black font-bold uppercase tracking-widest text-xs h-9">
                <CheckCircle className="h-3 w-3 mr-2" /> Complete Match
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Search Input */}
      <div className="glass-card p-4 border border-zinc-800 rounded-xl flex items-center gap-3">
        <div className="flex-1 relative">
          <Input
            type="text"
            placeholder="Search by player name or team..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border-zinc-700 pl-10 text-white placeholder-zinc-500 focus:border-brand h-10"
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
            <Search className="w-5 h-5" />
          </div>
        </div>
        {searchQuery && (
          <Button 
            type="button" 
            onClick={() => setSearchQuery("")} 
            className="bg-zinc-850 hover:bg-zinc-800 text-zinc-300 font-bold uppercase tracking-wider text-xs h-10 px-4"
          >
            <X className="h-4 w-4 mr-2" /> Clear
          </Button>
        )}
      </div>

      <form action={onSubmitAction} className="glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
        <input type="hidden" name="match_id" value={matchId} />
        <input type="hidden" name="team_ids" value={sortedTeams.map(t => t.id).join(",")} />
        
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-3.5">
              <h2 className="text-lg font-bold uppercase tracking-widest text-white">Bulk Score Entry</h2>
              {autosaveStatus === "saving" && (
                <span className="text-xs text-yellow-500 font-sans animate-pulse font-bold tracking-wider">Autosaving...</span>
              )}
              {autosaveStatus === "saved" && (
                <span className="text-xs text-green-500 font-sans font-bold tracking-wider">All changes autosaved</span>
              )}
              {autosaveStatus === "error" && (
                <span className="text-xs text-red-500 font-sans font-bold tracking-wider">Autosave failed!</span>
              )}
            </div>
            <Button type="submit" disabled={isSaving} className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-9 disabled:opacity-50">
              <Save className="h-4 w-4 mr-2" /> {isSaving ? "Saving..." : "Save All Scores"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {sortedTeams.map(team => {
              const teamPlayers = players.filter(p => p.tournament_team_id === team.id);
              const stats = calculateTeamStats(team.id);
              const matchesSearch = !searchQuery.trim() || 
                team.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                teamPlayers.some(p => p.player_name.toLowerCase().includes(searchQuery.toLowerCase()));

              return (
                <div 
                  key={team.id} 
                  className={`p-5 bg-zinc-900/50 rounded-xl border flex flex-col justify-between gap-5 transition-all ${
                    matchesSearch ? "border-zinc-800" : "hidden"
                  }`}
                >
                  {/* Card Header: Slot, Team Name, Stats summary */}
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {team.room_slot && (
                        <span className="bg-brand text-white font-bold text-xs px-2.5 py-1 rounded shrink-0">Slot {team.room_slot}</span>
                      )}
                      <h3 className="font-bold text-white text-base uppercase tracking-wider truncate" title={team.team_name}>
                        {team.team_name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold text-white">
                        <span>K:</span>
                        <span className="text-zinc-300">{stats.totalKills}</span>
                        <input type="hidden" name={`kills_${team.id}`} value={stats.totalKills} />
                      </div>
                      <div className="bg-brand/10 border border-brand/20 rounded px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold text-brand">
                        <span>PTS:</span>
                        <span>{stats.points}</span>
                        <input type="hidden" name={`points_${team.id}`} value={stats.points} />
                      </div>
                    </div>
                  </div>

                  {/* Placement & Team Actions */}
                  <div className="flex items-center justify-between gap-4 py-1">
                    <div className="flex items-center gap-2.5">
                      <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Placement</label>
                      <select
                        name={`placement_${team.id}`}
                        className="w-20 h-10 text-center font-bold text-sm bg-zinc-950 border border-zinc-700 rounded text-white focus:outline-none focus:border-brand"
                        value={scores[team.id]?.placement?.toString() || ""}
                        onChange={(e) => handlePlacementChange(team.id, e.target.value)}
                      >
                        <option value="">-</option>
                        {Array.from({ length: Math.max(teams.length, 25) }).map((_, i) => {
                          const pVal = i + 1;
                          const isTaken = Object.entries(scores).some(([tId, s]) => tId !== team.id && s.placement === pVal);
                          return (
                            <option key={pVal} value={pVal.toString()} disabled={isTaken}>
                              {pVal}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleTeamAlive(team.id, true)}
                        className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white rounded transition-all"
                      >
                        Revive
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleTeamAlive(team.id, false)}
                        className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-red-400 rounded transition-all"
                      >
                        Kill
                      </button>
                    </div>
                  </div>

                  {/* Player Roster status in 2x2 sub-grid */}
                  {teamPlayers.length > 0 && (
                    <div className="pt-3.5 border-t border-zinc-800/50 space-y-2.5 mt-auto">
                      <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold font-sans block">Roster & Status</span>
                      
                      <div className="grid grid-cols-2 gap-2.5">
                        {teamPlayers.map(p => {
                          const isAlive = alivePlayers[p.id] !== false;
                          const isQueryMatched = searchQuery.trim() !== "" && p.player_name.toLowerCase().includes(searchQuery.toLowerCase());
                          return (
                            <div 
                              key={p.id} 
                              className={`p-3 rounded border flex flex-col justify-between gap-2.5 transition-all ${
                                isQueryMatched 
                                  ? "bg-brand/10 border-brand shadow-[0_0_10px_rgba(230,0,40,0.2)]" 
                                  : "bg-zinc-950 border-zinc-900/60"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5 min-w-0">
                                <span className={`text-xs font-bold truncate ${isQueryMatched ? 'text-white underline decoration-brand decoration-2' : 'text-zinc-300'}`} title={p.player_name}>
                                  {p.player_name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleTogglePlayerAlive(p.id, !isAlive)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all border shrink-0 ${
                                    isAlive
                                      ? "bg-green-950/40 border-green-500/30 text-green-400 hover:bg-green-900/20"
                                      : "bg-zinc-900 border-zinc-850 text-zinc-500 line-through"
                                  }`}
                                >
                                  {isAlive ? "Alive" : "Dead"}
                                </button>
                              </div>
                              
                              <div className="flex items-center justify-between gap-2 border-t border-zinc-900 pt-2">
                                <span className="text-xs text-zinc-500 font-bold uppercase">Kills</span>
                                <Input 
                                  type="number" 
                                  name={`player_kill_${team.id}_${p.id}`}
                                  min={0}
                                  className={`w-16 h-8 text-sm font-bold text-center bg-zinc-900 border-zinc-700 px-1 shrink-0 ${
                                    !isAlive ? "opacity-50 cursor-not-allowed bg-zinc-950/40" : ""
                                  }`} 
                                  placeholder="0"
                                  value={scores[team.id]?.playerKills?.[p.id] || ""}
                                  onChange={(e) => handleKillChange(team.id, p.id, e.target.value)}
                                  readOnly={!isAlive}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {matchingTeamsCount === 0 && sortedTeams.length > 0 && (
            <div className="text-center py-12 text-zinc-500 font-sans italic text-base">
              No matching players or teams found.
            </div>
          )}
          
          {sortedTeams.length === 0 && (
            <div className="text-center py-8 text-zinc-500 font-sans italic text-sm">
              No verified teams found for this tournament.
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
