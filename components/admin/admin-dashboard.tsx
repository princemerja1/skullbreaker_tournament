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
import { formatCurrency } from "@/lib/utils";
import type { Settings, Team } from "@/types";
import { Download, LogOut, Search, Trash2 } from "lucide-react";

interface AdminTeam extends Team {
  players?: { player_name: string; bgmi_id: string; is_substitute: boolean }[];
  leaderboard?: { kills: number; placement_points: number; total_points: number; rank: number | null } | { kills: number; placement_points: number; total_points: number; rank: number | null }[];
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
                <th className="py-2 pr-4">Gateway</th>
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
                  <td className="py-3 pr-4 capitalize text-zinc-400">{team.payment_gateway}</td>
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
                  await updateLeaderboardScore(fd);
                  router.refresh();
                }}
                className="flex flex-wrap items-end gap-3 rounded-lg border border-zinc-800 p-4"
              >
                <input type="hidden" name="team_id" value={team.id} />
                <div className="min-w-[120px] flex-1 font-medium">{team.team_name}</div>
                <div>
                  <Label className="text-xs">Kills</Label>
                  <Input name="kills" type="number" defaultValue={lb?.kills ?? 0} className="w-20" />
                </div>
                <div>
                  <Label className="text-xs">Placement Pts</Label>
                  <Input
                    name="placement_points"
                    type="number"
                    defaultValue={lb?.placement_points ?? 0}
                    className="w-24"
                  />
                </div>
                <div className="text-sm text-zinc-500">
                  Total: {(lb?.kills ?? 0) + (lb?.placement_points ?? 0)} | Rank: {lb?.rank ?? "—"}
                </div>
                <Button type="submit" size="sm">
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
