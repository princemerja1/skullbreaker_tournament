import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateAllLeaderboardScores } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSlotNo, getPlacementPoints } from "@/lib/utils";

export function LeaderboardTab({ teams }: { teams: any[] }) {
  const router = useRouter();

  const [activeRoundTab, setActiveRoundTab] = useState<1 | 2 | 3>(1);

  const [scores, setScores] = useState(() => {
    return teams.map((team) => {
      const lb = Array.isArray(team.leaderboard)
        ? team.leaderboard[0]
        : team.leaderboard;
      return {
        team_id: team.id,
        team_name: team.team_name,
        logo_url: team.logo_url,
        registration_id: team.registration_id,
        r1_kills: lb?.r1_kills ?? 0,
        r1_rank: lb?.r1_rank ?? 0,
        r2_kills: lb?.r2_kills ?? 0,
        r2_rank: lb?.r2_rank ?? 0,
        r3_kills: lb?.r3_kills ?? 0,
        r3_rank: lb?.r3_rank ?? 0,
        total_kills: lb?.total_kills ?? 0,
        total_placement: lb?.total_placement ?? 0,
        total_points: lb?.total_points ?? 0,
        rank: lb?.rank ?? null,
        players: team.players?.map((p: any) => ({
          id: p.id,
          player_name: p.player_name,
          is_substitute: p.is_substitute,
          r1_kills: p.r1_kills ?? 0,
          r2_kills: p.r2_kills ?? 0,
          r3_kills: p.r3_kills ?? 0,
        })) ?? [],
      };
    });
  });

  const updateScoreField = (
    teamId: string,
    field: "r1_rank" | "r2_rank" | "r3_rank",
    value: number,
  ) => {
    setScores((prev) =>
      prev.map((s) => {
        if (s.team_id !== teamId) return s;
        const nextState = { ...s, [field]: value };
        const r1Points = getPlacementPoints(nextState.r1_rank);
        const r2Points = getPlacementPoints(nextState.r2_rank);
        const r3Points = getPlacementPoints(nextState.r3_rank);
        nextState.total_kills =
          Number(nextState.r1_kills) +
          Number(nextState.r2_kills) +
          Number(nextState.r3_kills);
        nextState.total_placement = r1Points + r2Points + r3Points;
        nextState.total_points =
          nextState.total_kills + nextState.total_placement;
        return nextState;
      }),
    );
  };

  const updatePlayerScoreField = (
    teamId: string,
    playerId: string,
    field: "r1_kills" | "r2_kills" | "r3_kills",
    value: number,
  ) => {
    setScores((prev) =>
      prev.map((s) => {
        if (s.team_id !== teamId) return s;

        const newPlayers = s.players.map((p: any) => {
          if (p.id !== playerId) return p;
          return { ...p, [field]: value };
        });

        const newR1Kills = newPlayers.reduce((acc: number, p: any) => acc + (p.r1_kills || 0), 0);
        const newR2Kills = newPlayers.reduce((acc: number, p: any) => acc + (p.r2_kills || 0), 0);
        const newR3Kills = newPlayers.reduce((acc: number, p: any) => acc + (p.r3_kills || 0), 0);

        const nextState = { ...s, players: newPlayers, r1_kills: newR1Kills, r2_kills: newR2Kills, r3_kills: newR3Kills };
        
        const r1Points = getPlacementPoints(nextState.r1_rank);
        const r2Points = getPlacementPoints(nextState.r2_rank);
        const r3Points = getPlacementPoints(nextState.r3_rank);
        
        nextState.total_kills = nextState.r1_kills + nextState.r2_kills + nextState.r3_kills;
        nextState.total_placement = r1Points + r2Points + r3Points;
        nextState.total_points = nextState.total_kills + nextState.total_placement;
        
        return nextState;
      }),
    );
  };

  const sortedScores = [...scores].sort((a, b) => {
    return getSlotNo(a.registration_id) - getSlotNo(b.registration_id);
  });

  const getUsedRanksForRound = (roundNum: 1 | 2 | 3) => {
    const used = new Set<number>();
    scores.forEach((s) => {
      const val =
        roundNum === 1 ? s.r1_rank : roundNum === 2 ? s.r2_rank : s.r3_rank;
      if (val > 0) {
        used.add(val);
      }
    });
    return used;
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Leaderboard</h2>
      <Card>
        <form
          action={async (fd) => {
            const res = await updateAllLeaderboardScores(fd);
            if (res?.error) {
              alert(res.error);
            } else {
              alert("Leaderboard saved successfully!");
              router.refresh();
            }
          }}
        >
          <CardHeader className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>Leaderboard Management</CardTitle>
              <div className="flex items-center gap-2 bg-zinc-900/60 p-1 rounded-lg border border-zinc-800">
                {([1, 2, 3] as const).map((rNum) => (
                  <button
                    key={rNum}
                    type="button"
                    onClick={() => setActiveRoundTab(rNum)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                      activeRoundTab === rNum
                        ? "bg-brand text-black shadow-lg shadow-brand/20 font-bold"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Round {rNum}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-zinc-500">
              * The list below shows teams sorted by their assigned Room Slot.
              Adjust scores and click "Save Leaderboard" at the bottom to submit.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {sortedScores.map((s) => {
              const usedRanks = getUsedRanksForRound(activeRoundTab);
              const currentVal =
                activeRoundTab === 1
                  ? s.r1_rank
                  : activeRoundTab === 2
                    ? s.r2_rank
                    : s.r3_rank;
              const currentKills =
                activeRoundTab === 1
                  ? s.r1_kills
                  : activeRoundTab === 2
                    ? s.r2_kills
                    : s.r3_kills;

              return (
                <div
                  key={s.team_id}
                  className="grid grid-cols-1 lg:grid-cols-[220px_1fr_120px_150px] gap-4 items-start lg:items-center rounded-lg border border-zinc-800 p-4 bg-zinc-950/20 hover:border-zinc-700/80 transition-colors"
                >
                  <input type="hidden" name={`team_${s.team_id}_r1_kills`} value={s.r1_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r1_rank`} value={s.r1_rank} />
                  <input type="hidden" name={`team_${s.team_id}_r2_kills`} value={s.r2_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r2_rank`} value={s.r2_rank} />
                  <input type="hidden" name={`team_${s.team_id}_r3_kills`} value={s.r3_kills} />
                  <input type="hidden" name={`team_${s.team_id}_r3_rank`} value={s.r3_rank} />

                  {/* Team Details */}
                  <div className="flex items-center gap-3">
                    {s.logo_url ? (
                      <img
                        src={s.logo_url}
                        alt={s.team_name}
                        className="h-10 w-10 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-zinc-850 flex items-center justify-center text-[12px] text-zinc-400 font-bold">
                        {s.team_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-white text-base flex items-center gap-2">
                        {s.team_name}
                        <span className="bg-brand/20 text-brand text-[10px] px-1.5 py-0.5 rounded font-mono font-bold border border-brand/20">
                          Slot {getSlotNo(s.registration_id) === 999 ? "N/A" : getSlotNo(s.registration_id)}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">
                        ID: {s.registration_id}
                      </div>
                    </div>
                  </div>

                  {/* Player Kills Grid */}
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-medium mb-1.5 flex justify-between items-center">
                      <span>Player Kills (R{activeRoundTab})</span>
                      <span className="text-brand font-bold bg-brand/10 px-1.5 py-0.5 rounded">Team Kills: {currentKills}</span>
                    </Label>
                    <div className="grid grid-cols-2 xl:grid-cols-3 gap-2">
                      {s.players?.map((p: any) => {
                        const pKills = activeRoundTab === 1 ? p.r1_kills : activeRoundTab === 2 ? p.r2_kills : p.r3_kills;
                        return (
                          <div key={p.id} className="flex items-center justify-between gap-2 bg-zinc-900/50 p-2 rounded border border-zinc-800/50">
                            <span className="text-xs font-medium text-zinc-200 truncate max-w-[100px]" title={p.player_name}>
                              {p.player_name} {p.is_substitute && <span className="text-zinc-600 text-[10px]">(Sub)</span>}
                            </span>
                            <Input
                              type="number"
                              name={`player_${p.id}_r${activeRoundTab}_kills`}
                              value={pKills}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value) || 0);
                                updatePlayerScoreField(
                                  s.team_id,
                                  p.id,
                                  activeRoundTab === 1 ? "r1_kills" : activeRoundTab === 2 ? "r2_kills" : "r3_kills",
                                  val
                                );
                              }}
                              className="h-6 w-14 text-xs bg-zinc-900 border-zinc-700 px-1 text-center font-bold text-white"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rank Selector */}
                  <div>
                    <Label className="text-[10px] text-zinc-400 font-medium mb-1.5 block">
                      Rank (R{activeRoundTab})
                    </Label>
                    <select
                      value={currentVal}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        updateScoreField(
                          s.team_id,
                          activeRoundTab === 1 ? "r1_rank" : activeRoundTab === 2 ? "r2_rank" : "r3_rank",
                          val,
                        );
                      }}
                      className="flex h-9 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 text-sm text-white focus:ring-brand focus:border-brand"
                    >
                      <option value={0}>None</option>
                      {Array.from({ length: 16 }, (_, i) => i + 1).map((r) => {
                        const isDisabled = r !== currentVal && usedRanks.has(r);
                        return (
                          <option key={r} value={r} disabled={isDisabled}>
                            #{r} ({getPlacementPoints(r)} pt) {isDisabled ? " (Taken)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Real-time Summary */}
                  <div className="flex flex-row lg:flex-col justify-between lg:justify-center items-center lg:items-end border-t border-zinc-800 lg:border-t-0 pt-3 lg:pt-0">
                    <div className="text-xs text-zinc-400 flex items-center gap-2">
                      Kills: <span className="text-white font-bold">{s.total_kills}</span>
                    </div>
                    <div className="text-xs text-zinc-400 flex items-center gap-2">
                      Place: <span className="text-white font-bold">{s.total_placement}</span>
                    </div>
                    <div className="text-sm font-black text-brand mt-1 bg-brand/10 px-2 py-0.5 rounded">
                      {s.total_points} PTS <span className="text-zinc-500 font-normal mx-1">|</span> #{s.rank ?? "—"}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="pt-4 flex justify-end">
              <Button type="submit" size="lg" className="w-full sm:w-auto px-8 font-bold">
                Save Leaderboard
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
