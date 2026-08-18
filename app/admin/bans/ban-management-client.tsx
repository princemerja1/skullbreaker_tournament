"use client";

import { useState, useEffect, useTransition } from "react";
import {
  ShieldAlert,
  Plus,
  Search,
  Filter,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Clock,
  UserX,
  Users,
  Trophy,
  History,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGlobalBan, revokeGlobalBan, reactivateGlobalBan } from "@/app/actions/v2-admin";
import type { BannedEntity } from "@/types";

export interface TournamentDisqualificationRecord {
  id: string;
  type: "team" | "player";
  targetName: string;
  contact: string;
  tournamentId?: string;
  tournamentName: string;
  reason: string;
  disqualifiedAt: string | null;
}

interface BanManagementClientProps {
  initialBans: BannedEntity[];
  initialDqRecords?: TournamentDisqualificationRecord[];
}

export function BanManagementClient({ initialBans, initialDqRecords = [] }: BanManagementClientProps) {
  const [bans, setBans] = useState<BannedEntity[]>(initialBans);
  const [dqRecords, setDqRecords] = useState<TournamentDisqualificationRecord[]>(initialDqRecords);
  
  // Sync state when props update
  useEffect(() => {
    setBans(initialBans);
  }, [initialBans]);

  useEffect(() => {
    setDqRecords(initialDqRecords);
  }, [initialDqRecords]);

  const [currentTab, setCurrentTab] = useState<"global" | "dq_history">("global");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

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

  const openAddModalWithPrefill = (type: string, value: string, prefillReason: string) => {
    setEntityType(type);
    setEntityValue(value);
    setReason(prefillReason);
    setIsAddModalOpen(true);
  };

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

    // Optimistic update
    setBans((prev) => prev.map((b) => (b.id === banId ? { ...b, is_active: false } : b)));

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("banId", banId);
        await revokeGlobalBan(formData);
      } catch (err: any) {
        alert("Failed to unban entity: " + err?.message);
        // Rollback
        setBans(initialBans);
      }
    });
  };

  const handleReactivate = (banId: string, value: string) => {
    if (!confirm(`Are you sure you want to RE-BAN "${value}"?`)) return;

    // Optimistic update
    setBans((prev) => prev.map((b) => (b.id === banId ? { ...b, is_active: true } : b)));

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("banId", banId);
        await reactivateGlobalBan(formData);
      } catch (err: any) {
        alert("Failed to reactivate ban: " + err?.message);
        // Rollback
        setBans(initialBans);
      }
    });
  };

  // Filtered Bans
  const filteredBans = bans.filter((ban) => {
    const matchesSearch =
      ban.entity_value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ban.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ban.game && ban.game.toLowerCase().includes(searchTerm.toLowerCase()));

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

  // Filtered Tournament DQs
  const filteredDqRecords = dqRecords.filter((dq) => {
    return (
      dq.targetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dq.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dq.tournamentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      dq.contact.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const activeCount = bans.filter(
    (b) =>
      b.is_active &&
      (b.ban_type === "permanent" || !b.expires_at || new Date(b.expires_at) > new Date())
  ).length;

  const inactiveCount = bans.length - activeCount;

  return (
    <div className="space-y-6 font-sans">
      {/* Header & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-red-500/10 border border-red-500/30 text-red-400 text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded">
              Platform Integrity & Anti-Cheat
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold uppercase tracking-tight text-white flex items-center gap-3">
            <ShieldAlert className="h-7 w-7 text-red-500" />
            Bans & Blacklist Management
          </h1>
          <p className="text-xs text-zinc-400 font-sans mt-0.5">
            Active and historical blacklist records across Player IGNs, WhatsApp Numbers, Squads, and User Accounts.
          </p>
        </div>

        <Button
          onClick={() => {
            setEntityType("player_ign");
            setEntityValue("");
            setReason("");
            setIsAddModalOpen(true);
          }}
          className="bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider text-xs flex items-center gap-2 shadow-lg shadow-red-600/20"
        >
          <Plus className="h-4 w-4" />
          Add Global Ban
        </Button>
      </div>

      {/* Stats Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-5 border-l-4 border-l-red-500 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider font-mono">
            Active Global Bans
          </p>
          <p className="text-3xl font-black text-red-400 font-mono">{activeCount}</p>
          <p className="text-[10px] text-zinc-500 font-mono">Blocked platform-wide</p>
        </div>

        <div className="glass-card p-5 border-l-4 border-l-zinc-600 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider font-mono">
            Revoked / Expired
          </p>
          <p className="text-3xl font-black text-zinc-400 font-mono">{inactiveCount}</p>
          <p className="text-[10px] text-zinc-500 font-mono">Previous / lifted bans</p>
        </div>

        <div className="glass-card p-5 border-l-4 border-l-yellow-500 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider font-mono">
            Tournament DQs
          </p>
          <p className="text-3xl font-black text-yellow-400 font-mono">{dqRecords.length}</p>
          <p className="text-[10px] text-zinc-500 font-mono">Disqualified squads & players</p>
        </div>

        <div className="glass-card p-5 border-l-4 border-l-brand rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider font-mono">
            Total Records Logged
          </p>
          <p className="text-3xl font-black text-white font-mono">{bans.length + dqRecords.length}</p>
          <p className="text-[10px] text-zinc-500 font-mono">All-time enforcement history</p>
        </div>
      </div>

      {/* Main View Tabs (Global Blacklist vs Tournament DQ History) */}
      <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
        <button
          onClick={() => setCurrentTab("global")}
          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 ${
            currentTab === "global"
              ? "bg-zinc-800 text-white border border-zinc-700"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <ShieldAlert className="h-4 w-4 text-red-500" />
          Global Blacklist ({bans.length})
        </button>

        <button
          onClick={() => setCurrentTab("dq_history")}
          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 ${
            currentTab === "dq_history"
              ? "bg-zinc-800 text-white border border-zinc-700"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <History className="h-4 w-4 text-yellow-500" />
          Tournament Disqualifications ({dqRecords.length})
        </button>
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

        {currentTab === "global" && (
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
              <option value="ALL">All Statuses ({bans.length})</option>
              <option value="active">Active Only ({activeCount})</option>
              <option value="inactive">Expired / Revoked ({inactiveCount})</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: Global Bans Table */}
      {currentTab === "global" && (
        <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-[10px] font-mono font-bold">
                <tr>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Banned Target / Value</th>
                  <th className="px-5 py-3.5">Reason & Evidence</th>
                  <th className="px-5 py-3.5 text-center">Duration</th>
                  <th className="px-5 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {filteredBans.length > 0 ? (
                  filteredBans.map((ban) => {
                    const isExpired =
                      ban.ban_type === "temporary" &&
                      ban.expires_at &&
                      new Date(ban.expires_at) < new Date();
                    const isActive = ban.is_active && !isExpired;

                    return (
                      <tr key={ban.id} className="hover:bg-zinc-900/40 transition-colors">
                        <td className="px-5 py-3.5 align-top">
                          <span className="inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700 rounded font-mono">
                            {ban.entity_type.replace("_", " ")}
                          </span>
                          {ban.game && ban.game !== "ALL" && (
                            <span className="block text-[9px] text-zinc-500 font-mono mt-1">
                              Game: {ban.game}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 align-top font-bold text-white font-mono text-sm">
                          {ban.entity_value}
                        </td>
                        <td className="px-5 py-3.5 align-top max-w-xs">
                          <p className="text-zinc-300 text-xs font-medium">{ban.reason}</p>
                          {ban.evidence_url && (
                            <a
                              href={ban.evidence_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-brand hover:underline text-[11px] inline-flex items-center gap-1 mt-1 font-bold"
                            >
                              <span>View Evidence</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-center align-top font-mono">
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
                        <td className="px-5 py-3.5 text-center align-top font-mono">
                          <span
                            className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest border rounded ${
                              isActive
                                ? "bg-red-500/10 text-red-400 border-red-500/30"
                                : isExpired
                                ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                                : "bg-zinc-800 text-zinc-500 border-zinc-700"
                            }`}
                          >
                            {isActive ? "Active Ban" : isExpired ? "Expired" : "Revoked / Lifted"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right align-top">
                          {isActive ? (
                            <Button
                              onClick={() => handleRevoke(ban.id, ban.entity_value)}
                              disabled={isPending}
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 border-emerald-800/40 bg-emerald-950/20 text-emerald-400 hover:bg-emerald-900/40 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ml-auto"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Lift Ban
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
                    <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-mono text-xs">
                      No matching banned entities found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Tournament Disqualifications History Log */}
      {currentTab === "dq_history" && (
        <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
          <div className="p-4 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase text-white tracking-wider">
                Tournament Disqualifications Audit Log
              </h3>
              <p className="text-[11px] text-zinc-500 font-mono">
                Squads and players disqualified from specific championships during verification or live matches.
              </p>
            </div>
            <span className="text-xs font-mono text-yellow-400 font-bold">
              {filteredDqRecords.length} Incidents
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-[10px] font-mono font-bold">
                <tr>
                  <th className="px-5 py-3.5">Incident Type</th>
                  <th className="px-5 py-3.5">Entity / Name</th>
                  <th className="px-5 py-3.5">Tournament</th>
                  <th className="px-5 py-3.5">Reason & Notes</th>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {filteredDqRecords.length > 0 ? (
                  filteredDqRecords.map((dq) => (
                    <tr key={`${dq.type}-${dq.id}`} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-5 py-3.5 align-top">
                        <span
                          className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded font-mono border ${
                            dq.type === "team"
                              ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                              : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                          }`}
                        >
                          {dq.type === "team" ? "Squad DQ" : "Player DQ"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <p className="font-bold text-white font-mono text-sm">{dq.targetName}</p>
                        <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                          Contact / Team: {dq.contact}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <span className="text-zinc-200 font-medium">{dq.tournamentName}</span>
                      </td>
                      <td className="px-5 py-3.5 align-top max-w-xs text-zinc-300">
                        {dq.reason}
                      </td>
                      <td className="px-5 py-3.5 align-top text-zinc-500 font-mono text-[11px]">
                        {dq.disqualifiedAt
                          ? new Date(dq.disqualifiedAt).toLocaleString()
                          : "Historical"}
                      </td>
                      <td className="px-5 py-3.5 text-right align-top">
                        <Button
                          onClick={() =>
                            openAddModalWithPrefill(
                              dq.type === "team" ? "team_name" : "player_ign",
                              dq.targetName,
                              `Escalated from DQ in ${dq.tournamentName}: ${dq.reason}`
                            )
                          }
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 border-red-800/40 bg-red-950/20 text-red-400 hover:bg-red-900/40 hover:text-white text-xs font-bold uppercase tracking-wider ml-auto flex items-center gap-1"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Escalate to Global Ban
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-mono text-xs">
                      No tournament disqualifications recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
                className="text-zinc-500 hover:text-white text-sm"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Game Filter
                  </Label>
                  <select
                    value={game}
                    onChange={(e) => setGame(e.target.value)}
                    className="mt-1.5 w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="ALL">All Games</option>
                    <option value="BGMI">BGMI</option>
                    <option value="Free Fire">Free Fire</option>
                    <option value="Valorant">Valorant</option>
                  </select>
                </div>

                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Ban Type
                  </Label>
                  <select
                    value={banType}
                    onChange={(e) => setBanType(e.target.value as any)}
                    className="mt-1.5 w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="permanent">Permanent</option>
                    <option value="temporary">Temporary</option>
                  </select>
                </div>
              </div>

              {banType === "temporary" && (
                <div>
                  <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Duration (Days)
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    value={durationDays}
                    onChange={(e) => setDurationDays(parseInt(e.target.value, 10))}
                    className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                  />
                </div>
              )}

              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Reason for Ban
                </Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Wallhack / payment fraud / toxic behavior..."
                  className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Evidence URL (Optional)
                </Label>
                <Input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://drive.google.com/... or screenshot URL"
                  className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-900">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  className="border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider"
                >
                  {isPending ? "Creating Ban..." : "Confirm & Ban"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
