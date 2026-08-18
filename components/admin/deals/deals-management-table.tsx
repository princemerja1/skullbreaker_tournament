"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  Trophy,
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock,
  Archive,
  Search,
  SlidersHorizontal,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Organization } from "@/types/org";

interface DealsTableProps {
  organizations: (Organization & { tournaments?: { id: string }[] })[];
}

export function DealsManagementTable({ organizations }: DealsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredOrgs = useMemo(() => {
    return organizations.filter((org) => {
      const matchesSearch =
        org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        org.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (org.contact_email && org.contact_email.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return false;

      if (statusFilter === "all") return !org.is_archived;
      if (statusFilter === "archived") return !!org.is_archived;
      return org.deal_status === statusFilter && !org.is_archived;
    });
  }, [organizations, searchTerm, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search by org name, slug, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-zinc-950 border-zinc-800 text-xs text-white placeholder-zinc-600 font-mono"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs text-zinc-500 font-mono flex items-center gap-1">
            <SlidersHorizontal className="h-3 w-3" /> Filter:
          </span>
          {["all", "active", "pending", "suspended", "archived"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase tracking-wider transition-colors ${
                statusFilter === st
                  ? "bg-brand text-white shadow"
                  : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orgs Table */}
      <div className="glass-card overflow-hidden border border-zinc-800 rounded-xl">
        {filteredOrgs.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Building2 className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white uppercase tracking-wider mb-1">
              No Organizations Found
            </h3>
            <p className="text-zinc-500 font-sans text-xs mb-4">
              Try adjusting your search query or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 font-mono">
                  <th className="p-4">Organization</th>
                  <th className="p-4">Subdomain</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Tournaments</th>
                  <th className="p-4">Plan / Quotas</th>
                  <th className="p-4">Contract Expiry</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-sans text-xs">
                {filteredOrgs.map((org) => {
                  const tourneyCount = org.tournaments?.length || 0;
                  const maxTourneys = org.features?.max_tournaments || 10;
                  const maxTeams = org.features?.max_teams_per_tournament || 100;

                  return (
                    <tr key={org.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-brand flex-shrink-0 overflow-hidden">
                            {org.logo_url ? (
                              <img
                                src={org.logo_url}
                                alt={org.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              org.name.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-sm leading-tight">
                              {org.name}
                            </h4>
                            {org.contact_email && (
                              <p className="text-[11px] text-zinc-500 font-mono">
                                {org.contact_email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 font-mono text-xs text-zinc-300">
                        <span className="bg-zinc-900 px-2 py-1 rounded border border-zinc-800 text-brand">
                          {org.slug}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold uppercase font-mono tracking-wider ${
                            org.is_archived
                              ? "bg-zinc-800 text-zinc-400 border border-zinc-700"
                              : org.deal_status === "active"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : org.deal_status === "pending"
                              ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}
                        >
                          {org.is_archived ? (
                            <Archive className="h-3 w-3" />
                          ) : org.deal_status === "active" ? (
                            <CheckCircle className="h-3 w-3" />
                          ) : org.deal_status === "pending" ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {org.is_archived ? "Archived" : org.deal_status}
                        </span>
                      </td>

                      <td className="p-4 text-zinc-300 font-mono text-xs">
                        <span className="flex items-center gap-1.5">
                          <Trophy className="h-3.5 w-3.5 text-zinc-500" />
                          {tourneyCount} / {maxTourneys}
                        </span>
                      </td>

                      <td className="p-4 text-zinc-400 font-mono text-[11px]">
                        <span className="text-zinc-200 uppercase font-bold">
                          {org.billing_cycle || "Free"}
                        </span>{" "}
                        • {maxTeams} teams/tourney
                      </td>

                      <td className="p-4 text-[11px] text-zinc-500 font-mono">
                        {org.deal_expires_at ? (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(org.deal_expires_at).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-zinc-600">No Expiry</span>
                        )}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/o/${org.slug}`} target="_blank">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-zinc-400 hover:text-white"
                              title="View Public Site"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <Link href={`/admin/deals/${org.id}`}>
                            <Button
                              size="sm"
                              className="h-7 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-bold uppercase tracking-wider text-[10px]"
                            >
                              Manage
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
