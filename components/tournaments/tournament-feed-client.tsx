"use client";

import { branding } from "@/config/branding";
import { EmptyState } from "@/components/ui/empty-state";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Calendar, Users, Trophy, ChevronRight, Search, Building2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TournamentWithOrg {
  id: string;
  name: string;
  slug: string;
  game: string;
  status: string;
  max_teams: number;
  banner_url: string | null;
  prize_pool: string | null;
  entry_fee: number;
  start_date: string | null;
  format: string;
  org_id?: string | null;
  organizations?: {
    id: string;
    name: string;
    slug: string;
    logo_url: string | null;
    deal_status: string;
  } | null;
}

interface Props {
  initialTournaments: TournamentWithOrg[];
}

type FilterType = "all" | "skullbreaker" | "external";

export function TournamentFeedClient({ initialTournaments }: Props) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredTournaments = useMemo(() => {
    return initialTournaments.filter((t) => {
      // 1. Filter by category
      if (activeFilter === "skullbreaker" && t.org_id !== null) {
        return false;
      }
      if (activeFilter === "external" && !t.org_id) {
        return false;
      }

      // 2. Filter by search query (org name or tournament name)
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = t.name.toLowerCase().includes(query);
        const matchesOrg = t.organizations?.name?.toLowerCase().includes(query);
        const matchesGame = t.game.toLowerCase().includes(query);
        return matchesName || matchesOrg || matchesGame;
      }

      return true;
    });
  }, [initialTournaments, activeFilter, searchQuery]);

  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      {/* Controls Bar: Filter Tabs & Search */}
      <div className="glass-card p-3 sm:p-4 rounded-2xl border border-zinc-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 sm:gap-2 w-full md:w-auto bg-zinc-950 p-1 rounded-xl border border-zinc-900 overflow-x-auto no-scrollbar scrollbar-none">
          <button
            onClick={() => setActiveFilter("all")}
            className={`px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider rounded-lg transition-all whitespace-nowrap ${
              activeFilter === "all"
                ? "bg-brand text-white shadow-lg"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            All ({initialTournaments.length})
          </button>
          <button
            onClick={() => setActiveFilter("skullbreaker")}
            className={`px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider rounded-lg transition-all whitespace-nowrap ${
              activeFilter === "skullbreaker"
                ? "bg-brand text-white shadow-lg"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            ${branding.shortName} ({initialTournaments.filter(t => !t.org_id).length})
          </button>
          <button
            onClick={() => setActiveFilter("external")}
            className={`px-3 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider rounded-lg transition-all whitespace-nowrap ${
              activeFilter === "external"
                ? "bg-brand text-white shadow-lg"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Partner Orgs ({initialTournaments.filter(t => !!t.org_id).length})
          </button>
        </div>

        {/* Search by Org / Tournament */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Org or Tournament..."
            className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl pl-10 pr-9 py-2.5 sm:py-2 text-xs font-mono placeholder-zinc-600 focus:outline-none focus:border-brand transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Grid of Tournaments */}
      {filteredTournaments.length === 0 ? (
        <div className="text-center py-16 sm:py-24 px-4 bg-zinc-900/40 border border-zinc-800 rounded-2xl">
          <Trophy className="h-12 w-12 sm:h-16 sm:w-16 text-zinc-600 mx-auto mb-3 sm:mb-4" />
          <h2 className="text-xl sm:text-2xl font-bold uppercase text-white mb-2">No Matches Found</h2>
          <p className="text-zinc-500 font-sans text-xs sm:text-sm">
            {searchQuery ? `No tournaments matching "${searchQuery}"` : "No tournaments available for this category."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredTournaments.map((tournament, idx) => {
            const org = tournament.organizations;
            const isExternalOrg = !!tournament.org_id && !!org;
            const detailHref = isExternalOrg 
              ? `/o/${org.slug}/tournaments/${tournament.slug}?from=main`
              : `/tournaments/${tournament.slug}`;

            return (
              <div 
                key={tournament.id}
                className="glass-card group h-full flex flex-col rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-700 transition-all animate-fade-in-up"
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                {/* Card Banner Header */}
                <div className="aspect-video relative overflow-hidden bg-zinc-900 border-b border-zinc-800">
                  <Link href={detailHref} className="relative block w-full h-full">
                    {tournament.banner_url ? (
                      <Image 
                        src={tournament.banner_url}
                        alt={tournament.name}
                        fill
                        unoptimized
                        loading="lazy"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                        <Trophy className="h-10 w-10 sm:h-12 sm:w-12 text-zinc-700" />
                      </div>
                    )}
                  </Link>
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />
                  
                  {/* Status Badge */}
                  <div className="absolute top-3 left-3 sm:top-4 sm:left-4 pointer-events-none">
                    <span className={`inline-flex px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-bold uppercase tracking-widest ${
                      tournament.status === 'registration' ? 'bg-brand text-white' : 
                      tournament.status === 'ongoing' ? 'bg-yellow-500 text-black' :
                      'bg-zinc-800 text-zinc-300 border border-zinc-700'
                    }`}>
                      {tournament.status}
                    </span>
                  </div>

                  {/* External Org Logo Badge (Top Right) */}
                  {isExternalOrg && (
                    <Link 
                      href={`/o/${org.slug}`} 
                      className="absolute top-3 right-3 sm:top-4 sm:right-4 h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center hover:scale-110 transition-transform drop-shadow-md"
                      title={`Organized by ${org.name}`}
                    >
                      {org.logo_url ? (
                        <img src={org.logo_url} alt={org.name} className="h-full w-full object-contain" />
                      ) : (
                        <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-brand" />
                      )}
                    </Link>
                  )}
                </div>
                
                {/* Card Content Body */}
                <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2">
                      <span className="text-brand text-[10px] sm:text-xs font-bold tracking-widest uppercase bg-brand/10 px-2 py-0.5 border border-brand/20 flex items-center gap-1.5">
                        {tournament.game === "BGMI" && <img src="/logos/bgmi.png" alt="BGMI" className="h-3 sm:h-3.5 object-contain" />}
                        {tournament.game === "Valorant" && <img src="/logos/valorant.png" alt="Valorant" className="h-3 sm:h-3.5 object-contain" />}
                        {tournament.game}
                      </span>
                      <span className="text-zinc-500 text-[10px] sm:text-xs font-bold tracking-widest font-sans uppercase">
                        {tournament.format} format
                      </span>
                    </div>

                    {/* Org Name Sub-badge */}
                    {isExternalOrg && (
                      <Link 
                        href={`/o/${org.slug}`} 
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] sm:text-[11px] font-mono text-zinc-300 hover:text-white hover:border-brand/40 transition-colors mb-2"
                      >
                        <Building2 className="h-3 w-3 text-brand" />
                        <span>by <strong className="text-white">{org.name}</strong></span>
                      </Link>
                    )}
                    
                    <Link href={detailHref}>
                      <h3 className="text-xl sm:text-2xl font-bold uppercase text-white mb-3 sm:mb-4 leading-tight group-hover:text-brand transition-colors">
                        {tournament.name}
                      </h3>
                    </Link>
                    
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-5 sm:mb-6 flex-1 font-sans">
                      <div>
                        <p className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Prize Pool</p>
                        <p className="text-white font-sans text-xs sm:text-sm font-semibold">{tournament.prize_pool || 'TBA'}</p>
                      </div>
                      <div>
                        <p className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Entry Fee</p>
                        <p className="text-white font-sans text-xs sm:text-sm font-semibold">
                          {tournament.entry_fee > 0 ? formatCurrency(tournament.entry_fee) : 'FREE'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Slots</p>
                        <p className="text-white font-sans text-xs sm:text-sm font-semibold flex items-center gap-1">
                          <Users className="h-3 w-3 text-zinc-400" /> {tournament.max_teams ?? "∞"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5 sm:mb-1">Start Date</p>
                        <p className="text-white font-sans text-xs sm:text-sm font-semibold flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500 flex-shrink-0" />
                          <span className="truncate">
                            {tournament.start_date ? formatDateTime(tournament.start_date) : 'TBA'}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <Link href={detailHref}>
                    <Button className="w-full bg-zinc-900 text-white hover:bg-brand hover:text-white border border-zinc-800 transition-all font-bold uppercase tracking-wider group-hover:border-brand text-xs sm:text-sm py-2.5 sm:py-3">
                      View Details <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

