"use client";

import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, User, Play, CheckCircle } from "lucide-react";
import { bulkSubmitMatchScores, updateMatchStatus } from "@/app/actions/v2-admin";
import { createBrowserClient } from "@/lib/supabase/client";

type Team = { id: string; team_name: string; room_slot?: number };
type Player = { id: string; player_name: string; tournament_team_id: string };

export function ScoreForm({
  matchId,
  matchStatus,
  pointSystem,
  teams,
  players,
  initialTeamResults,
  initialPlayerResults
}: {
  matchId: string;
  matchStatus: string;
  pointSystem: any;
  teams: Team[];
  players: Player[];
  initialTeamResults: any[];
  initialPlayerResults: any[];
}) {
  // state structure: { teamId: { placement: number, playerKills: { playerId: number } } }
  const [scores, setScores] = useState<Record<string, { placement: number | "", playerKills: Record<string, number> }>>({});

  useEffect(() => {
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
  }, [initialTeamResults, initialPlayerResults]);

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

      <form action={onSubmitAction} className="glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
        <input type="hidden" name="match_id" value={matchId} />
        <input type="hidden" name="team_ids" value={teams.map(t => t.id).join(",")} />
        
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
            <h2 className="text-lg font-bold uppercase tracking-widest text-white">Bulk Score Entry</h2>
            <Button type="submit" disabled={isSaving} className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-9 disabled:opacity-50">
              <Save className="h-4 w-4 mr-2" /> {isSaving ? "Saving..." : "Save All Scores"}
            </Button>
          </div>

          <div className="space-y-4">
            {teams.map(team => {
              const teamPlayers = players.filter(p => p.tournament_team_id === team.id);
              const stats = calculateTeamStats(team.id);

              return (
                <div key={team.id} className="p-4 bg-zinc-900/50 rounded-xl border border-zinc-800 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 w-full md:w-1/3">
                      {team.room_slot && (
                        <span className="bg-brand text-white font-bold text-sm px-2.5 py-1 rounded">Slot {team.room_slot}</span>
                      )}
                      <h3 className="font-bold text-white text-lg uppercase tracking-wider truncate">{team.team_name}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 w-full md:w-2/3 md:justify-end">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Placement</label>
                        <select
                          name={`placement_${team.id}`}
                          className="w-20 h-10 text-center font-bold text-base bg-zinc-950 border border-zinc-700 rounded text-white focus:outline-none focus:border-brand"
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
                      
                      <div className="bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 flex items-center gap-2 min-w-[80px] justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Kills:</span>
                        <span className="text-sm font-bold text-white">{stats.totalKills}</span>
                        <input type="hidden" name={`kills_${team.id}`} value={stats.totalKills} />
                      </div>
                      
                      <div className="bg-brand/10 border border-brand/20 rounded px-3 py-1.5 flex items-center gap-2 min-w-[80px] justify-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand">Pts:</span>
                        <span className="text-sm font-bold text-brand">{stats.points}</span>
                        <input type="hidden" name={`points_${team.id}`} value={stats.points} />
                      </div>
                    </div>
                  </div>

                  {teamPlayers.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-4 border-t border-zinc-800/50">
                      {teamPlayers.map(p => (
                        <div key={p.id} className="flex items-center gap-3 bg-zinc-950 p-2 rounded border border-zinc-800/50">
                          <span className="text-xs text-zinc-300 font-bold flex items-center gap-1.5 whitespace-nowrap" title={p.player_name}>
                            <User className="h-4 w-4 text-zinc-500 flex-shrink-0" />
                            <span>{p.player_name}</span>
                          </span>
                          <Input 
                            type="number" 
                            name={`player_kill_${team.id}_${p.id}`}
                            min={0}
                            className="w-14 h-8 text-sm font-bold text-center bg-zinc-900 border-zinc-700 px-1" 
                            placeholder="0"
                            value={scores[team.id]?.playerKills?.[p.id] || ""}
                            onChange={(e) => handleKillChange(team.id, p.id, e.target.value)}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          {teams.length === 0 && (
            <div className="text-center py-8 text-zinc-500 font-sans italic text-sm">
              No verified teams found for this tournament.
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
