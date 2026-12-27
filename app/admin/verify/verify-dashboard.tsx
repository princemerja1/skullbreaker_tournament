"use client";

import { Fragment, useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { verifyPayment } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ShieldCheck,
  Search,
  Check,
  X,
  ExternalLink,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Filter,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Gift,
} from "lucide-react";

type Tournament = {
  id: string;
  name: string;
  game: string;
  slug: string;
  org_id?: string | null;
  organizations?: { id: string; name: string; slug: string } | { id: string; name: string; slug: string }[] | null;
};

type Team = {
  id: string;
  team_name: string;
  captain_name: string;
  whatsapp: string;
  payment_status: string;
  payment_screenshot_url: string | null;
  registration_id: string;
  room_slot: number | null;
  logo_url: string | null;
  created_at: string;
  tournament_id: string;
  tournament: Tournament | null;
  transaction_id: string | null;
  verified_by?: string | null;
  has_free_slot?: boolean;
  free_slot_discount?: number;
  net_fee?: number;
  free_slot_source_tournament_id?: string | null;
  free_slot_source_tournament_name?: string | null;
};

type Player = {
  id: string;
  tournament_team_id: string;
  player_name: string;
  is_substitute: boolean;
};

interface VerifyDashboardProps {
  tournaments: Tournament[];
  teams: Team[];
  playersByTeam: Record<string, Player[]>;
}

export function VerifyDashboard({ tournaments, teams, playersByTeam }: VerifyDashboardProps) {
  const [selectedOrg, setSelectedOrg] = useState("all");
  const [selectedTournament, setSelectedTournament] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const uniqueOrgs = useMemo(() => {
    const orgMap = new Map<string, { id: string; name: string }>();
    tournaments.forEach((t) => {
      const org = Array.isArray(t.organizations) ? t.organizations[0] : t.organizations;
      if (org?.id && org?.name) {
        orgMap.set(org.id, { id: org.id, name: org.name });
      }
    });
    return Array.from(orgMap.values());
  }, [tournaments]);

  const filteredTournaments = useMemo(() => {
    if (selectedOrg === "all") return tournaments;
    if (selectedOrg === "core") return tournaments.filter((t) => !t.org_id && !(t.organizations as any)?.id);
    return tournaments.filter((t) => t.org_id === selectedOrg || (t.organizations as any)?.id === selectedOrg);
  }, [tournaments, selectedOrg]);

  const filteredTeams = useMemo(() => {
    return teams.filter(team => {
      // Org filter
      if (selectedOrg === "core") {
        if (team.tournament?.org_id || (team.tournament?.organizations as any)?.id) return false;
      } else if (selectedOrg !== "all") {
        if (team.tournament?.org_id !== selectedOrg && (team.tournament?.organizations as any)?.id !== selectedOrg) return false;
      }

      // Tournament filter
      if (selectedTournament !== "all" && team.tournament_id !== selectedTournament) return false;
      
      const isAiVerified = team.verified_by?.includes("AI") || team.transaction_id?.includes("AI Verified");
      if (selectedStatus === "pending" && team.payment_status !== "pending") return false;
      if (selectedStatus === "verified" && team.payment_status !== "verified") return false;
      if (selectedStatus === "verified_ai" && (!isAiVerified || team.payment_status !== "verified")) return false;
      if (selectedStatus === "verified_admin" && (isAiVerified || team.payment_status !== "verified")) return false;
      if (selectedStatus === "rejected" && team.payment_status !== "rejected") return false;
      if (selectedStatus === "free_slot" && !team.has_free_slot) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !team.team_name.toLowerCase().includes(q) &&
          !team.captain_name.toLowerCase().includes(q) &&
          !(team.registration_id || "").toLowerCase().includes(q)
        ) return false;
      }
      return true;
    });
  }, [teams, selectedOrg, selectedTournament, selectedStatus, searchQuery]);

  const counts = useMemo(() => {
    const base = teams.filter((team) => {
      if (selectedOrg === "core") {
        if (team.tournament?.org_id || (team.tournament?.organizations as any)?.id) return false;
      } else if (selectedOrg !== "all") {
        if (team.tournament?.org_id !== selectedOrg && (team.tournament?.organizations as any)?.id !== selectedOrg) return false;
      }
      if (selectedTournament !== "all" && team.tournament_id !== selectedTournament) return false;
      return true;
    });

    return {
      total: base.length,
      pending: base.filter(t => t.payment_status === "pending").length,
      verified: base.filter(t => t.payment_status === "verified").length,
      rejected: base.filter(t => t.payment_status === "rejected").length,
      freeSlot: base.filter(t => t.has_free_slot).length,
    };
  }, [teams, selectedOrg, selectedTournament]);

  const router = useRouter();

  function handleAction(teamId: string, action: string) {
    const formData = new FormData();
    formData.set("teamId", teamId);
    formData.set("action", action);
    startTransition(async () => {
      await verifyPayment(formData);
      router.refresh();
    });
  }

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    verified: "bg-green-500/10 text-green-500 border-green-500/20",
    rejected: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <ShieldCheck className="h-7 w-7 text-brand" />
            <h1 className="text-2xl font-black uppercase tracking-wider text-white">
              Team Verification
            </h1>
          </div>
          <p className="text-sm text-zinc-500 font-sans">
            Review and approve team registrations across all tournaments
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <button
          onClick={() => setSelectedStatus("all")}
          className={`glass-card p-4 border transition-all text-center cursor-pointer ${selectedStatus === "all" ? "border-brand/50 bg-brand/5" : "border-zinc-800 hover:border-zinc-700"}`}
        >
          <Users className="h-5 w-5 text-brand mx-auto mb-1" />
          <p className="text-2xl font-black text-white">{counts.total}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Total</p>
        </button>
        <button
          onClick={() => setSelectedStatus("pending")}
          className={`glass-card p-4 border transition-all text-center cursor-pointer ${selectedStatus === "pending" ? "border-yellow-500/50 bg-yellow-500/5" : "border-zinc-800 hover:border-zinc-700"}`}
        >
          <Clock className="h-5 w-5 text-yellow-500 mx-auto mb-1" />
          <p className="text-2xl font-black text-white">{counts.pending}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Pending</p>
        </button>
        <button
          onClick={() => setSelectedStatus("verified")}
          className={`glass-card p-4 border transition-all text-center cursor-pointer ${selectedStatus === "verified" ? "border-green-500/50 bg-green-500/5" : "border-zinc-800 hover:border-zinc-700"}`}
        >
          <CheckCircle2 className="h-5 w-5 text-green-500 mx-auto mb-1" />
          <p className="text-2xl font-black text-white">{counts.verified}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Verified</p>
        </button>
        <button
          onClick={() => setSelectedStatus("rejected")}
          className={`glass-card p-4 border transition-all text-center cursor-pointer ${selectedStatus === "rejected" ? "border-red-500/50 bg-red-500/5" : "border-zinc-800 hover:border-zinc-700"}`}
        >
          <XCircle className="h-5 w-5 text-red-500 mx-auto mb-1" />
          <p className="text-2xl font-black text-white">{counts.rejected}</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Rejected</p>
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 border border-zinc-800 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
        <div className="flex items-center gap-2 text-zinc-500">
          <Filter className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-widest">Filters</span>
        </div>

        <div className="flex-1 flex flex-col md:flex-row gap-3">
          {/* Organization Filter */}
          <select
            value={selectedOrg}
            onChange={(e) => {
              setSelectedOrg(e.target.value);
              setSelectedTournament("all");
            }}
            className="w-full md:w-44 h-10 bg-zinc-900 border border-zinc-800 rounded px-3 text-xs font-mono text-brand focus:outline-none focus:border-brand/50 transition-colors"
          >
            <option value="all">🏢 All Organizations</option>
            <option value="core">🏆 CHARUSAT SPOURAL Core</option>
            {uniqueOrgs.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>

          {/* Tournament Filter */}
          <select
            value={selectedTournament}
            onChange={e => setSelectedTournament(e.target.value)}
            className="flex-1 h-10 bg-zinc-900 border border-zinc-800 rounded px-3 text-sm text-zinc-200 font-sans focus:outline-none focus:border-brand/50 transition-colors"
          >
            <option value="all">All Tournaments</option>
            {filteredTournaments.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.game})
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value)}
            className="w-full md:w-48 h-10 bg-zinc-900 border border-zinc-800 rounded px-3 text-sm text-zinc-200 font-sans focus:outline-none focus:border-brand/50 transition-colors"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">All Verified</option>
            <option value="verified_ai">Verified by AI (Gemini)</option>
            <option value="verified_admin">Verified by Admin</option>
            <option value="free_slot">🎁 Free Slot Claims ({counts.freeSlot})</option>
            <option value="rejected">Rejected</option>
          </select>

          {/* Search */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search team, captain, or reg ID..."
              className="pl-10 h-10 bg-zinc-900 border-zinc-800 text-sm font-sans"
            />
          </div>
        </div>
      </div>

      {/* Teams Table */}
      <div className="glass-card border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-5 py-4 w-8">#</th>
                <th className="px-5 py-4">Team</th>
                <th className="px-5 py-4">Tournament</th>
                <th className="px-5 py-4 text-center">Reg ID</th>
                <th className="px-5 py-4 text-center">Slot</th>
                <th className="px-5 py-4 text-center">Status</th>
                <th className="px-5 py-4 text-center">Proof</th>
                <th className="px-5 py-4 text-center">Date</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {filteredTeams.length > 0 ? (
                filteredTeams.map((team, idx) => {
                  const teamPlayers = playersByTeam[team.id] || [];
                  const isExpanded = expandedTeam === team.id;
                  return (
                    <Fragment key={team.id}>
                      <tr
                        key={team.id}
                        className={`transition-colors group cursor-pointer ${isExpanded ? "bg-zinc-900/60" : "hover:bg-zinc-900/40"}`}
                        onClick={() => setExpandedTeam(isExpanded ? null : team.id)}
                      >
                        <td className="px-5 py-4 text-zinc-600 font-mono text-xs">{idx + 1}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {team.logo_url ? (
                              <img src={team.logo_url} alt="" className="w-8 h-8 rounded-full object-cover border border-zinc-800" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-500">
                                {team.team_name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-white text-sm">{team.team_name}</p>
                                {team.has_free_slot && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 rounded" title="Free Slot Claimed">
                                    <Gift className="h-3 w-3 text-yellow-400" />
                                    {team.free_slot_discount ? `₹${team.free_slot_discount} Off` : "Free Slot"}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-zinc-500">{team.captain_name} · {team.whatsapp}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs font-bold text-zinc-300 bg-zinc-800/80 px-2 py-1 rounded">
                            {team.tournament?.name || "Unknown"}
                          </span>
                          <span className="text-[10px] text-zinc-600 ml-1.5">{team.tournament?.game}</span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className="font-mono text-xs text-zinc-400">{team.registration_id || "-"}</span>
                        </td>
                        <td className="px-5 py-4 text-center font-bold text-brand">
                          {team.room_slot ? `Slot ${team.room_slot}` : "-"}
                        </td>
                        <td className="px-5 py-4 text-center">
                          {team.payment_status === "verified" ? (
                            (team.verified_by?.includes("AI") || team.transaction_id?.includes("AI Verified")) ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded shadow-[0_0_10px_rgba(168,85,247,0.15)]">
                                <Sparkles className="h-3 w-3 text-purple-400 animate-pulse" /> Verified by AI
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest bg-green-500/10 text-green-500 border border-green-500/20 rounded">
                                <CheckCircle2 className="h-3 w-3 text-green-500" /> Verified
                              </span>
                            )
                          ) : (
                            <span className={`inline-flex px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${statusColors[team.payment_status] || "bg-zinc-800 text-zinc-400 border-zinc-700"}`}>
                              {team.payment_status}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center" onClick={e => e.stopPropagation()}>
                          {team.payment_screenshot_url ? (
                            <a
                              href={team.payment_screenshot_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-brand hover:text-brand-hover font-bold text-xs transition-colors"
                            >
                              <ImageIcon className="h-3.5 w-3.5" />
                              View
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-zinc-600 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center text-zinc-500 text-xs font-mono">
                          {new Date(team.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                        </td>
                        <td className="px-5 py-4 text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex justify-end items-center gap-2">
                            {team.payment_status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => handleAction(team.id, "approve")}
                                  className="h-8 px-3 bg-green-600 hover:bg-green-500 text-white text-xs font-bold uppercase tracking-wider gap-1"
                                >
                                  <Check className="h-3.5 w-3.5" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={isPending}
                                  onClick={() => handleAction(team.id, "reject")}
                                  className="h-8 px-3 bg-zinc-800 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider gap-1"
                                >
                                  <X className="h-3.5 w-3.5" /> Reject
                                </Button>
                              </>
                            )}
                            {team.payment_status === "verified" && (
                              <span className="text-green-500/60 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                              </span>
                            )}
                            {team.payment_status === "rejected" && (
                              <Button
                                size="sm"
                                disabled={isPending}
                                onClick={() => handleAction(team.id, "approve")}
                                className="h-8 px-3 bg-zinc-800 hover:bg-green-600 text-white text-xs font-bold uppercase tracking-wider gap-1"
                              >
                                <Check className="h-3.5 w-3.5" /> Re-Approve
                              </Button>
                            )}
                            <button className="p-1 text-zinc-600 hover:text-zinc-300 transition-colors">
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded row — roster details */}
                      {isExpanded && (
                        <tr key={`${team.id}-details`} className="bg-zinc-950/80">
                          <td colSpan={9} className="px-5 py-4">
                            <div className="flex flex-wrap gap-6">
                              {/* Payment Screenshot Preview */}
                              {team.payment_screenshot_url && (
                                <div className="shrink-0">
                                  <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-2">Payment Proof</p>
                                  <a href={team.payment_screenshot_url} target="_blank" rel="noreferrer">
                                    <img
                                      src={team.payment_screenshot_url}
                                      alt="Payment Screenshot"
                                      className="w-40 h-auto rounded border border-zinc-800 hover:border-brand/50 transition-colors"
                                    />
                                  </a>
                                </div>
                              )}

                              {/* Roster */}
                              <div className="flex-1 min-w-[200px]">
                                <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-2">Roster ({teamPlayers.length} players)</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {teamPlayers.map(p => (
                                    <div key={p.id} className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800/50 rounded px-3 py-2">
                                      <div className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-400">
                                        {p.player_name.charAt(0).toUpperCase()}
                                      </div>
                                      <div>
                                        <p className="text-xs font-bold text-zinc-200">{p.player_name}</p>
                                      </div>
                                      {p.is_substitute && (
                                        <span className="ml-auto text-[9px] bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded uppercase tracking-widest font-bold">Sub</span>
                                      )}
                                    </div>
                                  ))}
                                  {teamPlayers.length === 0 && (
                                    <p className="text-xs text-zinc-600 col-span-2">No players registered</p>
                                  )}
                                </div>
                              </div>

                              {/* Registration Info */}
                              <div className="shrink-0 min-w-[180px]">
                                <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-2">Registration Info</p>
                                <div className="space-y-1.5 text-xs font-sans">
                                  <div className="flex justify-between gap-4">
                                    <span className="text-zinc-500">Verified By</span>
                                    {(team.verified_by?.includes("AI") || team.transaction_id?.includes("AI Verified")) ? (
                                      <span className="text-purple-400 font-bold text-xs flex items-center gap-1">
                                        <Sparkles className="h-3 w-3" /> Gemini AI
                                      </span>
                                    ) : team.payment_status === "verified" ? (
                                      <span className="text-zinc-300 font-bold text-xs">Manual (Admin)</span>
                                    ) : (
                                      <span className="text-zinc-500 font-mono">—</span>
                                    )}
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-zinc-500">Reg ID</span>
                                    <span className="text-zinc-300 font-mono">{team.registration_id}</span>
                                  </div>
                                  {team.transaction_id && (
                                    <div className="flex justify-between gap-4">
                                      <span className="text-zinc-500">Transaction ID</span>
                                      <span className="text-zinc-300 font-mono bg-zinc-900 border border-zinc-800 px-1 py-0.5 rounded text-[11px] select-all">{team.transaction_id}</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between gap-4">
                                    <span className="text-zinc-500">Room Slot</span>
                                    <span className="text-brand font-bold">{team.room_slot || "—"}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-zinc-500">WhatsApp</span>
                                    <span className="text-zinc-300 font-mono">{team.whatsapp}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-zinc-500">Registered</span>
                                    <span className="text-zinc-300">
                                      {new Date(team.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                                    </span>
                                  </div>
                                  {team.has_free_slot && (
                                    <div className="mt-3 pt-2.5 border-t border-zinc-800 space-y-1 text-xs">
                                      <p className="text-[10px] uppercase tracking-widest text-yellow-500 font-bold mb-1 flex items-center gap-1">
                                        <Gift className="h-3 w-3" /> Free Slot Breakdown
                                      </p>
                                      {team.free_slot_discount !== undefined && (
                                        <div className="flex justify-between gap-4">
                                          <span className="text-zinc-500">Free Slot Value</span>
                                          <span className="text-green-400 font-bold">₹{team.free_slot_discount}</span>
                                        </div>
                                      )}
                                      {team.net_fee !== undefined && (
                                        <div className="flex justify-between gap-4">
                                          <span className="text-zinc-500">Net Fee Paid</span>
                                          <span className="text-white font-bold">₹{team.net_fee}</span>
                                        </div>
                                      )}
                                      {team.free_slot_source_tournament_name && (
                                        <div className="flex justify-between gap-4">
                                          <span className="text-zinc-500">Won In</span>
                                          <span className="text-zinc-300 font-medium truncate max-w-[120px]">{team.free_slot_source_tournament_name}</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <ShieldCheck className="h-10 w-10 text-zinc-700" />
                      <p className="text-zinc-500 font-sans text-sm">No teams match your filters</p>
                      <button
                        onClick={() => { setSelectedTournament("all"); setSelectedStatus("all"); setSearchQuery(""); }}
                        className="text-brand text-xs font-bold uppercase tracking-widest hover:underline mt-1"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Footer count */}
        <div className="border-t border-zinc-800 px-5 py-3 bg-zinc-900/30 flex justify-between items-center">
          <p className="text-xs text-zinc-500 font-sans">
            Showing <span className="text-zinc-300 font-bold">{filteredTeams.length}</span> of <span className="text-zinc-300 font-bold">{teams.length}</span> registrations
          </p>
          {isPending && (
            <span className="text-xs text-brand font-bold uppercase tracking-widest animate-pulse">
              Processing...
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
