"use client";

import { useState, useTransition } from "react";
import { ShieldAlert, Plus, Search, Filter, RotateCcw, ExternalLink, ShieldCheck, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGlobalBan, revokeGlobalBan, reactivateGlobalBan } from "@/app/actions/v2-admin";
import type { BannedEntity } from "@/types";

interface BanManagementClientProps {
  initialBans: BannedEntity[];
}

export function BanManagementClient({ initialBans }: BanManagementClientProps) {
  const [bans, setBans] = useState<BannedEntity[]>(initialBans);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("active");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Form State
  const [entityType, setEntityType] = useState<string>("player_ign");
  const [entityValue, setEntityValue] = useState("");
  const [reason, setReason] = useState("");
  const [game, setGame] = useState("ALL");
  const [banType, setBanType] = useState<"permanent" | "temporary">("permanent");
  const [durationDays, setDurationDays] = useState(30);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreateBan = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!entityValue.trim() || !reason.trim()) {
      setFormError("Entity Value and Reason are required.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("entityType", entityType);
        formData.append("entityValue", entityValue.trim());
        formData.append("reason", reason.trim());
        formData.append("game", game);
        formData.append("banType", banType);
        formData.append("durationDays", durationDays.toString());
        if (evidenceUrl) formData.append("evidenceUrl", evidenceUrl.trim());

        await createGlobalBan(formData);
        setIsAddModalOpen(false);
        setEntityValue("");
        setReason("");
        setEvidenceUrl("");
      } catch (err: any) {
        setFormError(err?.message || "Failed to create ban");
      }
    });
  };

  const handleRevoke = (banId: string, value: string) => {
    if (!confirm(`Are you sure you want to UNBAN / lift the ban for "${value}"?`)) return;

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("banId", banId);
        await revokeGlobalBan(formData);
      } catch (err: any) {
        alert("Failed to unban entity: " + err?.message);
      }
    });
  };

  const handleReactivate = (banId: string, value: string) => {
    if (!confirm(`Are you sure you want to RE-BAN "${value}"?`)) return;

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("banId", banId);
        await reactivateGlobalBan(formData);
      } catch (err: any) {
        alert("Failed to reactivate ban: " + err?.message);
      }
    });
  };

  // Filtered Bans
  const filteredBans = bans.filter((ban) => {
    const matchesSearch =
      ban.entity_value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ban.reason.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === "ALL" || ban.entity_type === selectedType;

    const isExpired =
      ban.ban_type === "temporary" &&
      ban.expires_at &&
      new Date(ban.expires_at) < new Date();

    const isActiveNow = ban.is_active && !isExpired;

    const matchesStatus =
      statusFilter === "ALL"
        ? true
        : statusFilter === "active"
        ? isActiveNow
        : !isActiveNow;

    return matchesSearch && matchesType && matchesStatus;
  });

  const activeCount = bans.filter(
    (b) =>
      b.is_active &&
      (b.ban_type === "permanent" || !b.expires_at || new Date(b.expires_at) > new Date())
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
            <ShieldAlert className="h-8 w-8 text-red-500" />
            Platform Ban Control Hub
          </h1>
          <p className="text-xs text-zinc-400 font-sans mt-1">
            Global blacklist enforcement across User Accounts, WhatsApp Numbers, Player IGNs, and Team Names.
          </p>
        </div>

        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider text-xs flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Global Ban
        </Button>
      </div>

      {/* Stats Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-5 border border-zinc-800 rounded-xl">
          <p className="text-xs uppercase font-bold text-zinc-500 tracking-wider">Total Active Bans</p>
          <p className="text-3xl font-bold text-red-500 mt-2">{activeCount}</p>
        </div>
        <div className="glass-card p-5 border border-zinc-800 rounded-xl">
          <p className="text-xs uppercase font-bold text-zinc-500 tracking-wider">Player IGN Bans</p>
          <p className="text-3xl font-bold text-white mt-2">
            {bans.filter((b) => b.is_active && b.entity_type === "player_ign").length}
          </p>
        </div>
        <div className="glass-card p-5 border border-zinc-800 rounded-xl">
          <p className="text-xs uppercase font-bold text-zinc-500 tracking-wider">WhatsApp Bans</p>
          <p className="text-3xl font-bold text-white mt-2">
            {bans.filter((b) => b.is_active && b.entity_type === "whatsapp").length}
          </p>
        </div>
        <div className="glass-card p-5 border border-zinc-800 rounded-xl">
          <p className="text-xs uppercase font-bold text-zinc-500 tracking-wider">Team Name Bans</p>
          <p className="text-3xl font-bold text-white mt-2">
            {bans.filter((b) => b.is_active && b.entity_type === "team_name").length}
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-card p-4 border border-zinc-800 rounded-xl flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search by IGN, WhatsApp number, Team name, or Reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-zinc-900 border-zinc-800 text-white text-xs"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand font-medium"
          >
            <option value="ALL">All Entity Types</option>
            <option value="player_ign">Player IGN</option>
            <option value="whatsapp">WhatsApp Number</option>
            <option value="team_name">Team Name</option>
            <option value="user_id">User Account ID</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand font-medium"
          >
            <option value="active">Active Bans</option>
            <option value="inactive">Expired / Revoked</option>
            <option value="ALL">All Statuses</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Banned Entity Value</th>
                <th className="px-6 py-4">Reason & Evidence</th>
                <th className="px-6 py-4 text-center">Duration</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {filteredBans.length > 0 ? (
                filteredBans.map((ban) => {
                  const isExpired =
                    ban.ban_type === "temporary" &&
                    ban.expires_at &&
                    new Date(ban.expires_at) < new Date();
                  const isActive = ban.is_active && !isExpired;

                  return (
                    <tr key={ban.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-6 py-4 align-top">
                        <span className="inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700 rounded">
                          {ban.entity_type.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top font-bold text-white font-mono">
                        {ban.entity_value}
                      </td>
                      <td className="px-6 py-4 align-top max-w-xs">
                        <p className="text-zinc-300 text-xs font-medium">{ban.reason}</p>
                        {ban.evidence_url && (
                          <a
                            href={ban.evidence_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand hover:underline text-[11px] inline-flex items-center gap-1 mt-1 font-bold"
                          >
                            <span>Evidence</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center align-top">
                        {ban.ban_type === "permanent" ? (
                          <span className="text-xs font-bold uppercase tracking-wider text-red-400">
                            Permanent
                          </span>
                        ) : (
                          <div className="text-xs text-zinc-400">
                            <span className="font-bold text-yellow-400 block">Temporary</span>
                            <span className="text-[10px]">
                              Until {new Date(ban.expires_at!).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center align-top">
                        <span
                          className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${
                            isActive
                              ? "bg-red-500/10 text-red-500 border-red-500/20"
                              : "bg-zinc-800 text-zinc-500 border-zinc-700"
                          }`}
                        >
                          {isActive ? "Active" : isExpired ? "Expired" : "Revoked"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right align-top">
                        {isActive ? (
                          <Button
                            onClick={() => handleRevoke(ban.id, ban.entity_value)}
                            disabled={isPending}
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 border-green-800/40 bg-green-950/20 text-green-400 hover:bg-green-900/40 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ml-auto"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Unban / Lift Ban
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleReactivate(ban.id, ban.entity_value)}
                            disabled={isPending}
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 border-red-800/40 bg-red-950/20 text-red-400 hover:bg-red-900/40 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ml-auto"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Re-Ban
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-sans">
                    No matching banned entities found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Ban Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-red-500" />
                <h2 className="text-base font-bold uppercase tracking-wider text-white">
                  Add Global Ban
                </h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateBan} className="space-y-4">
              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Target Entity Type
                </Label>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                  className="mt-1.5 w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="player_ign">Player In-Game Name (IGN)</option>
                  <option value="whatsapp">WhatsApp Number (+91...)</option>
                  <option value="team_name">Team Name</option>
                  <option value="user_id">User Account UUID</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Entity Value
                </Label>
                <Input
                  value={entityValue}
                  onChange={(e) => setEntityValue(e.target.value)}
                  placeholder={
                    entityType === "whatsapp"
                      ? "e.g. 9876543210"
                      : entityType === "player_ign"
                      ? "e.g. X_Terminator_X"
                      : "Enter exact value..."
                  }
                  className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Ban Reason
                </Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason for ban (e.g. Cheating, Toxicity, Fake Proof)"
                  className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Evidence Link (Optional)
                </Label>
                <Input
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Ban Duration
                  </Label>
                  <select
                    value={banType}
                    onChange={(e) => setBanType(e.target.value as any)}
                    className="mt-1 w-full bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="permanent">Permanent</option>
                    <option value="temporary">Temporary (Days)</option>
                  </select>
                </div>

                {banType === "temporary" && (
                  <div>
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Days
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      max={3650}
                      value={durationDays}
                      onChange={(e) => setDurationDays(parseInt(e.target.value) || 30)}
                      className="mt-1 bg-zinc-900 border-zinc-800 text-white text-xs h-8"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  className="border-zinc-800 bg-zinc-900 text-xs font-bold uppercase"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase"
                >
                  Create Ban
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
