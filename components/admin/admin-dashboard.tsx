"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteTeam,
  updateLeaderboardScore,
  updateSettings,
  adminLogout,
  updateAllLeaderboardScores,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, getPlacementPoints } from "@/lib/utils";
import type { Settings, Team } from "@/types";
import { Download, LogOut, Search, Trash2 } from "lucide-react";

interface AdminTeam extends Team {
  players?: { player_name: string; is_substitute: boolean }[];
  leaderboard?:
    | {
        r1_kills: number;
        r1_rank: number;
        r2_kills: number;
        r2_rank: number;
        r3_kills: number;
        r3_rank: number;
        total_kills: number;
        total_placement: number;
        total_points: number;
        rank: number | null;
      }
    | {
        r1_kills: number;
        r1_rank: number;
        r2_kills: number;
        r2_rank: number;
        r3_kills: number;
        r3_rank: number;
        total_kills: number;
        total_placement: number;
        total_points: number;
        rank: number | null;
      }[];
}

interface AdminDashboardProps {
  settings: Settings;
  teams: AdminTeam[];
  registeredCount: number;
  totalRevenue: number;
}

export function AdminDashboard({
  settings,
  teams,
  registeredCount,
  totalRevenue,
}: AdminDashboardProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const getSlotNo = (registrationId: string) => {
    if (!registrationId) return 999;
    const match = registrationId.match(/CTX-BGMI-(\d+)/);
    return match ? parseInt(match[1], 10) + 4 : 999;
  };

  const [activeRoundTab, setActiveRoundTab] = useState<1 | 2 | 3>(1);
  const [currentR1Map, setCurrentR1Map] = useState(
    settings.r1_map || "Erangel",
  );
  const [currentR2Map, setCurrentR2Map] = useState(
    settings.r2_map || "Miramar",
  );
  const [currentR3Map, setCurrentR3Map] = useState(settings.r3_map || "Sanhok");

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
      };
    });
  });

  const [prevTeams, setPrevTeams] = useState(teams);
  const teamsChanged =
    teams.length !== prevTeams.length ||
    teams.some((t, i) => t.id !== prevTeams[i]?.id);

  if (teamsChanged) {
    setPrevTeams(teams);
    setScores(
      teams.map((team) => {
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
        };
      }),
    );
  }

  const updateScoreField = (
    teamId: string,
    field:
      | "r1_kills"
      | "r1_rank"
      | "r2_kills"
      | "r2_rank"
      | "r3_kills"
      | "r3_rank",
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

  const filtered = teams.filter(
    (t) =>
      t.team_name.toLowerCase().includes(search.toLowerCase()) ||
      t.registration_id.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete team "${name}"? This cannot be undone.`)) return;
    await deleteTeam(id);
    router.refresh();
  }

  async function handleExport() {
    const res = await fetch("/api/admin/export-csv");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `teams-${Date.now()}.csv`;
    a.click();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-brand">Admin Dashboard</h1>
        <form action={adminLogout}>
          <Button type="submit" variant="secondary" size="sm">
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Teams</p>
            <p className="text-2xl font-bold">{registeredCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Slots Remaining</p>
            <p className="text-2xl font-bold text-brand">
              {Math.max(0, settings.max_teams - registeredCount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Revenue</p>
            <p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Status</p>
            <p className="text-2xl font-bold capitalize">
              {settings.tournament_status}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Tournament Started</p>
            <p className="text-2xl font-bold">
              {settings.tournament_started ? "Live" : "Upcoming"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tournament Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd) => {
              const r = await updateSettings(fd);
              setMessage(r?.error ?? "Settings saved");
              router.refresh();
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div>
              <Label>Tournament Name</Label>
              <Input
                name="tournament_name"
                defaultValue={settings.tournament_name}
              />
            </div>
            <div>
              <Label>Entry Fee (₹)</Label>
              <Input
                name="entry_fee"
                type="number"
                defaultValue={settings.entry_fee}
              />
            </div>
            <div>
              <Label>Max Teams</Label>
              <Input
                name="max_teams"
                type="number"
                defaultValue={settings.max_teams}
              />
            </div>
            <div>
              <Label>Tournament Date</Label>
              <Input
                name="tournament_date"
                type="datetime-local"
                defaultValue={settings.tournament_date.slice(0, 16)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Banner Image URL</Label>
              <Input
                name="banner_url"
                defaultValue={settings.banner_url ?? ""}
              />
            </div>
            <div>
              <Label>Status</Label>
              <select
                name="tournament_status"
                defaultValue={settings.tournament_status}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm"
              >
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Label>Tournament Started</Label>
                <p className="text-sm text-zinc-400">
                  Enable this when matches begin
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="tournament_started"
                  name="tournament_started"
                  type="checkbox"
                  defaultChecked={settings.tournament_started}
                  className="h-5 w-5 rounded border border-zinc-700 bg-zinc-900 text-brand focus:ring-brand"
                />
                <label
                  htmlFor="tournament_started"
                  className="text-sm text-zinc-200"
                >
                  Started
                </label>
              </div>
            </div>
            <div>
              <Label>Round 1 Map</Label>
              <select
                name="r1_map"
                defaultValue={settings.r1_map}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
              >
                <option value="Erangel">Erangel</option>
                <option value="Rondo">Rondo</option>
                <option value="Miramar">Miramar</option>
              </select>
            </div>
            <div>
              <Label>Round 2 Map</Label>
              <select
                name="r2_map"
                defaultValue={settings.r2_map}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
              >
                <option value="Erangel">Erangel</option>
                <option value="Rondo">Rondo</option>
                <option value="Miramar">Miramar</option>
              </select>
            </div>
            <div>
              <Label>Round 3 Map</Label>
              <select
                name="r3_map"
                defaultValue={settings.r3_map}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
              >
                <option value="Erangel">Erangel</option>
                <option value="Rondo">Rondo</option>
                <option value="Miramar">Miramar</option>
              </select>
            </div>
            <div>
              <Label>Round 1 Room ID</Label>
              <Input
                name="r1_room_id"
                defaultValue={settings.r1_room_id ?? ""}
              />
            </div>
            <div>
              <Label>Round 2 Room ID</Label>
              <Input
                name="r2_room_id"
                defaultValue={settings.r2_room_id ?? ""}
              />
            </div>
            <div>
              <Label>Round 3 Room ID</Label>
              <Input
                name="r3_room_id"
                defaultValue={settings.r3_room_id ?? ""}
              />
            </div>
            <div>
              <Label>Overlay Display Round</Label>
              <select
                name="active_round"
                defaultValue={settings.active_round ?? "overall"}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
              >
                <option value="overall">Overall Standings</option>
                <option value="r1">Round 1 ({settings.r1_map})</option>
                <option value="r2">Round 2 ({settings.r2_map})</option>
                <option value="r3">Round 3 ({settings.r3_map})</option>
                <option value="auto">Auto Cycle / Rotate</option>
              </select>
            </div>
            <div className="flex items-end w-full">
              <Button type="submit" className="w-full sm:w-auto">
                Save Settings
              </Button>
            </div>
          </form>
          {message && <p className="mt-2 text-sm text-zinc-400">{message}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle>Team Management</CardTitle>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="Search teams…"
                className="pl-8 w-full sm:w-48"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExport}
              className="w-full sm:w-auto"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="py-2 pr-4">Slot</th>
                <th className="py-2 pr-4">ID</th>
                <th className="py-2 pr-4">Team</th>
                <th className="py-2 pr-4">Captain</th>
                <th className="py-2 pr-4">WhatsApp</th>
                <th className="py-2 pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => (
                <tr key={team.id} className="border-b border-zinc-800/50">
                  <td className="py-3 pr-4 font-bold text-white">
                    Slot {getSlotNo(team.registration_id) === 999 ? "N/A" : getSlotNo(team.registration_id)}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-brand">
                    {team.registration_id}
                  </td>
                  <td className="py-3 pr-4">{team.team_name}</td>
                  <td className="py-3 pr-4">{team.captain_name}</td>
                  <td className="py-3 pr-4">{team.whatsapp}</td>
                  <td className="py-3">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(team.id, team.team_name)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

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
              Adjust scores and click "Save Leaderboard" at the bottom to
              submit.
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
                  className="flex flex-col gap-4 rounded-lg border border-zinc-800 p-4 lg:flex-row lg:items-center lg:gap-4 bg-zinc-950/20 hover:border-zinc-700/80 transition-colors"
                >
                  {/* Keep all round scores stored in state-controlled hidden inputs to send in one payload */}
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r1_kills`}
                    value={s.r1_kills}
                  />
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r1_rank`}
                    value={s.r1_rank}
                  />
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r2_kills`}
                    value={s.r2_kills}
                  />
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r2_rank`}
                    value={s.r2_rank}
                  />
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r3_kills`}
                    value={s.r3_kills}
                  />
                  <input
                    type="hidden"
                    name={`team_${s.team_id}_r3_rank`}
                    value={s.r3_rank}
                  />

                  {/* Team Details */}
                  <div className="flex items-center gap-3 w-full lg:w-auto lg:min-w-[200px] lg:flex-1">
                    {s.logo_url ? (
                      <img
                        src={s.logo_url}
                        alt={s.team_name}
                        className="h-8 w-8 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-zinc-850 flex items-center justify-center text-[10px] text-zinc-400 font-bold">
                        {s.team_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-white text-sm flex items-center gap-2">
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

                  {/* Active Round Controls */}
                  <div className="flex items-center gap-4 w-full lg:w-auto lg:min-w-[280px]">
                    <div className="flex-1">
                      <Label className="text-[10px] text-zinc-400 font-medium">
                        Kills (R{activeRoundTab})
                      </Label>
                      <Input
                        type="number"
                        value={currentKills}
                        onChange={(e) => {
                          const val = Math.max(
                            0,
                            parseInt(e.target.value) || 0,
                          );
                          updateScoreField(
                            s.team_id,
                            activeRoundTab === 1
                              ? "r1_kills"
                              : activeRoundTab === 2
                                ? "r2_kills"
                                : "r3_kills",
                            val,
                          );
                        }}
                        className="h-8 text-xs bg-zinc-900 border-zinc-800"
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-[10px] text-zinc-400 font-medium">
                        Rank (R{activeRoundTab})
                      </Label>
                      <select
                        value={currentVal}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          updateScoreField(
                            s.team_id,
                            activeRoundTab === 1
                              ? "r1_rank"
                              : activeRoundTab === 2
                                ? "r2_rank"
                                : "r3_rank",
                            val,
                          );
                        }}
                        className="flex h-8 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-white"
                      >
                        <option value={0}>None</option>
                        {Array.from({ length: 16 }, (_, i) => i + 1).map(
                          (r) => {
                            const isDisabled =
                              r !== currentVal && usedRanks.has(r);
                            return (
                              <option key={r} value={r} disabled={isDisabled}>
                                #{r} ({getPlacementPoints(r)} pt){" "}
                                {isDisabled ? " (Taken)" : ""}
                              </option>
                            );
                          },
                        )}
                      </select>
                    </div>
                  </div>

                  {/* Real-time Summary */}
                  <div className="flex flex-row items-center justify-between gap-4 lg:flex-col lg:items-end lg:gap-1 w-full lg:w-auto lg:min-w-[150px] py-1.5 border-t border-zinc-900 lg:border-none">
                    <div className="text-[11px] text-zinc-400 font-medium">
                      Total Kills:{" "}
                      <span className="text-white font-bold">
                        {s.total_kills}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 font-medium">
                      Total Place:{" "}
                      <span className="text-white font-bold">
                        {s.total_placement}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-brand">
                      Points: {s.total_points} | #{s.rank ?? "—"}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Single Save Button */}
            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                size="lg"
                className="w-full sm:w-auto px-8 font-bold"
              >
                Save Leaderboard
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>
    </div>
  );
}
