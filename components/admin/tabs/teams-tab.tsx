import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteTeam } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Download, Trash2, Mail, Loader2 } from "lucide-react";
import { getSlotNo } from "@/lib/utils";
import type { Team } from "@/types";

interface TeamsTabProps {
  teams: any[];
}

export function TeamsTab({ teams }: TeamsTabProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [isCheckingEmails, setIsCheckingEmails] = useState(false);

  const filtered = teams.filter(
    (t: any) =>
      t.team_name.toLowerCase().includes(search.toLowerCase()) ||
      t.registration_id.toLowerCase().includes(search.toLowerCase()),
  );

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete team "${name}"? This cannot be undone.`)) return;
    await deleteTeam(id);
    router.refresh();
  }

  async function handleVerify(id: string, name: string) {
    if (!confirm(`Confirm payment for "${name}"?`)) return;
    const { confirmTeamPayment } = await import("@/app/actions/admin");
    await confirmTeamPayment(id);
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

  async function handleCheckEmails() {
    setIsCheckingEmails(true);
    try {
      const res = await fetch("/api/verify-emails");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to check emails");
      alert(json.message + ". Verified " + json.verifiedCount + " teams.");
      router.refresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCheckingEmails(false);
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Teams</h2>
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
              variant="outline"
              size="sm"
              onClick={handleCheckEmails}
              disabled={isCheckingEmails}
              className="w-full sm:w-auto border-brand/50 text-brand hover:bg-brand/10"
            >
              {isCheckingEmails ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Auto Verify
            </Button>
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
                <th className="py-2 pr-4">Status / UTR</th>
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
                  <td className="py-3 pr-4">
                    <div className="flex flex-col gap-1">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full w-fit ${
                        team.payment_status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                      }`}>
                        {team.payment_status.toUpperCase()}
                      </span>
                      {team.payment_id && <span className="text-xs font-mono text-zinc-500">{team.payment_id}</span>}
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      {team.payment_status === "pending" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 border-green-500/30 text-green-500 hover:bg-green-500/10"
                          onClick={() => handleVerify(team.id, team.team_name)}
                        >
                          Verify
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="h-8"
                        onClick={() => handleDelete(team.id, team.team_name)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
