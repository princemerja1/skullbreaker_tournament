"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteTeam,
  updateLeaderboardScore,
  updateSettings,
  adminLogout,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, getPlacementPoints } from "@/lib/utils";
import type { Settings, Team } from "@/types";
import { Download, LogOut, Search, Trash2 } from "lucide-react";

interface AdminTeam extends Team {
  players?: { player_name: string; bgmi_id: string; is_substitute: boolean }[];
  leaderboard?: {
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
  } | {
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

  const filtered = teams.filter(
    (t) =>
      t.team_name.toLowerCase().includes(search.toLowerCase()) ||
      t.registration_id.toLowerCase().includes(search.toLowerCase())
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
            <p className="text-2xl font-bold capitalize">{settings.tournament_status}</p>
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
              <Input name="tournament_name" defaultValue={settings.tournament_name} />
            </div>
            <div>
              <Label>Entry Fee (₹)</Label>
              <Input name="entry_fee" type="number" defaultValue={settings.entry_fee} />
            </div>
            <div>
              <Label>Max Teams</Label>
              <Input name="max_teams" type="number" defaultValue={settings.max_teams} />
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
              <Input name="banner_url" defaultValue={settings.banner_url ?? ""} />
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
            <div className="flex items-end">
              <Button type="submit">Save Settings</Button>
            </div>
          </form>
          {message && <p className="mt-2 text-sm text-zinc-400">{message}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <CardTitle>Team Management</CardTitle>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="Search teams…"
                className="pl-8 w-48"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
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
        <CardHeader>
          <CardTitle>Leaderboard Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {teams.map((team) => {
            const lb = Array.isArray(team.leaderboard)
              ? team.leaderboard[0]
              : team.leaderboard;
            return (
              <form
                key={team.id}
                action={async (fd) => {
                  const res = await updateLeaderboardScore(fd);
                  if (res?.error) {
                    alert(res.error);
                  }
                  router.refresh();
                }}
                className="flex flex-col gap-4 rounded-lg border border-zinc-800 p-4 lg:flex-row lg:items-end lg:gap-3"
              >
                <input type="hidden" name="team_id" value={team.id} />
                <div className="min-w-[140px] font-medium text-white lg:mb-1">{team.team_name}</div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 flex-1">
                  {/* Round 1 */}
                  <div className="rounded border border-zinc-900 bg-zinc-950/40 p-2 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Round 1</span>
                    <div className="flex gap-2">
                      <div className="flex-[2_2_0%]">
                        <Label className="text-[9px] text-zinc-400">Kills</Label>
                        <Input name="r1_kills" type="number" defaultValue={lb?.r1_kills ?? 0} className="h-8 w-full text-xs px-2" />
                      </div>
                      <div className="flex-[3_3_0%]">
                        <Label className="text-[9px] text-zinc-400">Rank</Label>
                        <select
                          name="r1_rank"
                          defaultValue={lb?.r1_rank ?? 0}
                          className="flex h-8 w-full rounded-md border border-zinc-700 bg-zinc-900 px-1 text-xs text-white"
                        >
                          <option value={0}>None</option>
                          {Array.from({ length: 16 }, (_, i) => i + 1).map((r) => (
                            <option key={r} value={r}>
                              #{r} ({getPlacementPoints(r)} pt)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Round 2 */}
                  <div className="rounded border border-zinc-900 bg-zinc-950/40 p-2 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Round 2</span>
                    <div className="flex gap-2">
                      <div className="flex-[2_2_0%]">
                        <Label className="text-[9px] text-zinc-400">Kills</Label>
                        <Input name="r2_kills" type="number" defaultValue={lb?.r2_kills ?? 0} className="h-8 w-full text-xs px-2" />
                      </div>
                      <div className="flex-[3_3_0%]">
                        <Label className="text-[9px] text-zinc-400">Rank</Label>
                        <select
                          name="r2_rank"
                          defaultValue={lb?.r2_rank ?? 0}
                          className="flex h-8 w-full rounded-md border border-zinc-700 bg-zinc-900 px-1 text-xs text-white"
                        >
                          <option value={0}>None</option>
                          {Array.from({ length: 16 }, (_, i) => i + 1).map((r) => (
                            <option key={r} value={r}>
                              #{r} ({getPlacementPoints(r)} pt)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Round 3 */}
                  <div className="rounded border border-zinc-900 bg-zinc-950/40 p-2 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">Round 3</span>
                    <div className="flex gap-2">
                      <div className="flex-[2_2_0%]">
                        <Label className="text-[9px] text-zinc-400">Kills</Label>
                        <Input name="r3_kills" type="number" defaultValue={lb?.r3_kills ?? 0} className="h-8 w-full text-xs px-2" />
                      </div>
                      <div className="flex-[3_3_0%]">
                        <Label className="text-[9px] text-zinc-400">Rank</Label>
                        <select
                          name="r3_rank"
                          defaultValue={lb?.r3_rank ?? 0}
                          className="flex h-8 w-full rounded-md border border-zinc-700 bg-zinc-900 px-1 text-xs text-white"
                        >
                          <option value={0}>None</option>
                          {Array.from({ length: 16 }, (_, i) => i + 1).map((r) => (
                            <option key={r} value={r}>
                              #{r} ({getPlacementPoints(r)} pt)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 lg:flex-col lg:items-end lg:gap-1 min-w-[120px]">
                  <div className="text-xs text-zinc-400 font-medium">
                    Total Kills: <span className="text-white font-bold">{lb?.total_kills ?? 0}</span>
                  </div>
                  <div className="text-xs text-zinc-400 font-medium">
                    Total Place: <span className="text-white font-bold">{lb?.total_placement ?? 0}</span>
                  </div>
                  <div className="text-sm font-semibold text-brand">
                    Points: {lb?.total_points ?? 0} | #{lb?.rank ?? "—"}
                  </div>
                </div>

                <Button type="submit" size="sm" className="w-full lg:w-auto h-8">
                  Save
                </Button>
              </form>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
