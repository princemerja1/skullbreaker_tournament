"use client";

import { useState, useMemo } from "react";
import { formatCurrency } from "@/lib/utils";
import { Plus, Edit2, Settings2, Search, ArrowUpDown, Filter, ShieldCheck, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { DeleteTournamentModal } from "@/components/admin/delete-tournament-modal";

interface TournamentItem {
  id: string;
  name: string;
  game: string;
  slug: string;
  status: string;
  format: string;
  entry_fee: number;
  created_at?: string;
  org_id?: string | null;
  organizations?: any;
}

export function TournamentManagementTable({ tournaments }: { tournaments: TournamentItem[] }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name_asc" | "name_desc" | "status" | "entry_fee">("newest");
  const [filterType, setFilterType] = useState<"all" | "core" | "org">("all");
  const [selectedOrgId, setSelectedOrgId] = useState<string>("all");
  const [filterGame, setFilterGame] = useState<string>("all");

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

  const uniqueGames = useMemo(() => {
    const set = new Set<string>();
    tournaments.forEach((t) => {
      if (t.game) set.add(t.game);
    });
    return Array.from(set);
  }, [tournaments]);

  const filteredAndSortedTournaments = useMemo(() => {
    let result = [...tournaments];

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((t) => {
        const orgName = (Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name) || "";
        return (
          t.name.toLowerCase().includes(q) ||
          t.game.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q) ||
          orgName.toLowerCase().includes(q)
        );
      });
    }

    // Type filter
    if (filterType === "core") {
      result = result.filter((t) => !t.org_id && !(t as any).organizations?.id);
    } else if (filterType === "org") {
      result = result.filter((t) => !!t.org_id || !!(t as any).organizations?.id);
    }

    // Specific Org filter
    if (selectedOrgId !== "all") {
      result = result.filter((t) => t.org_id === selectedOrgId || (t.organizations as any)?.id === selectedOrgId);
    }

    // Game filter
    if (filterGame !== "all") {
      result = result.filter((t) => t.game === filterGame);
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === "name_asc") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "name_desc") {
        return b.name.localeCompare(a.name);
      }
      if (sortBy === "entry_fee") {
        return b.entry_fee - a.entry_fee;
      }
      if (sortBy === "status") {
        const statusOrder: Record<string, number> = { registration: 1, ongoing: 2, completed: 3, draft: 4 };
        return (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99);
      }
      if (sortBy === "oldest") {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      // Default: newest
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

    return result;
  }, [tournaments, search, sortBy, filterType, filterGame]);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="glass-card p-4 rounded-xl border border-zinc-800 bg-zinc-950/60 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search tournament, game, or org name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-brand/50 font-sans"
          />
        </div>

        {/* Filters & Sorting */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Type */}
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
            <button
              onClick={() => setFilterType("all")}
              className={`px-3 py-1 text-xs font-bold uppercase rounded tracking-wider transition-colors ${
                filterType === "all" ? "bg-brand text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType("core")}
              className={`px-3 py-1 text-xs font-bold uppercase rounded tracking-wider transition-colors ${
                filterType === "core" ? "bg-brand text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              Core
            </button>
            <button
              onClick={() => setFilterType("org")}
              className={`px-3 py-1 text-xs font-bold uppercase rounded tracking-wider transition-colors ${
                filterType === "org" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              External Orgs
            </button>
          </div>

          {/* Specific Org Filter */}
          {uniqueOrgs.length > 0 && (
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-brand text-xs font-bold uppercase tracking-wider rounded-lg px-3 py-2 focus:outline-none focus:border-brand"
            >
              <option value="all">🏢 All Partner Orgs</option>
              {uniqueOrgs.map((org) => (
                <option key={org.id} value={org.id}>{org.name}</option>
              ))}
            </select>
          )}

          {/* Game Filter */}
          {uniqueGames.length > 1 && (
            <select
              value={filterGame}
              onChange={(e) => setFilterGame(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold uppercase tracking-wider rounded-lg px-3 py-2 focus:outline-none focus:border-brand"
            >
              <option value="all">All Games</option>
              {uniqueGames.map((game) => (
                <option key={game} value={game}>{game}</option>
              ))}
            </select>
          )}

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-zinc-500 hidden sm:block" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold uppercase tracking-wider rounded-lg px-3 py-2 focus:outline-none focus:border-brand"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="name_asc">Sort: Name (A-Z)</option>
              <option value="name_desc">Sort: Name (Z-A)</option>
              <option value="status">Sort: Status</option>
              <option value="entry_fee">Sort: Highest Fee</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tournaments Table */}
      <div className="glass-card rounded-xl overflow-hidden border border-zinc-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Name / Game</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-center">Format</th>
                <th className="px-6 py-4 text-center">Entry Fee</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {filteredAndSortedTournaments.length > 0 ? (
                filteredAndSortedTournaments.map((tournament) => {
                  const orgObj = Array.isArray(tournament.organizations) ? tournament.organizations[0] : tournament.organizations;
                  const isExternalOrg = !!tournament.org_id || !!orgObj;
                  const orgDisplayName = orgObj?.name || (tournament.org_id ? "External Org" : null);

                  return (
                    <tr key={tournament.id} className="hover:bg-zinc-900/40 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-bold text-white uppercase tracking-wider flex items-center gap-2 flex-wrap">
                          <span>{tournament.name}</span>
                          {isExternalOrg ? (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3" /> Org: {orgDisplayName || "External"}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-brand/10 text-brand border border-brand/20 inline-flex items-center gap-1">
                              <ShieldCheck className="h-3 w-3" /> Core
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-brand font-mono mt-1">{tournament.game} • /{tournament.slug}</div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border ${
                          tournament.status === 'registration' ? 'bg-brand/10 text-brand border-brand/20' : 
                          tournament.status === 'ongoing' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                          'bg-zinc-800 text-zinc-400 border-zinc-700'
                        }`}>
                          {tournament.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300 font-mono uppercase text-xs">
                        {tournament.format}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300">
                        {tournament.entry_fee > 0 ? formatCurrency(tournament.entry_fee) : 'FREE'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Link href={`/admin/tournaments/${tournament.id}`}>
                            <Button variant="outline" size="sm" className="h-8 w-8 p-0 bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500" title="Manage Tournament">
                              <Settings2 className="h-4 w-4" />
                            </Button>
                          </Link>
                          <DeleteTournamentModal
                            tournamentId={tournament.id}
                            tournamentName={tournament.name}
                            triggerVariant="icon"
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 font-sans">
                    No tournaments match your search or filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
