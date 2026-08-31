"use client";

import { useState, useMemo, useTransition } from "react";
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
  Trash2,
  Phone,
  Mail,
  Loader2,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateOrgDealStatus, deleteOrganizationPermanently } from "@/app/actions/deals";
import type { Organization } from "@/types/org";

interface DealsTableProps {
  organizations: (Organization & { tournaments?: { id: string }[] })[];
}

export function DealsManagementTable({ organizations }: DealsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();
  const [actionOrgId, setActionOrgId] = useState<string | null>(null);

  const pendingOrgs = useMemo(() => {
    return organizations.filter((o) => o.deal_status === "pending" && !o.is_archived);
  }, [organizations]);

  const filteredOrgs = useMemo(() => {
    return organizations.filter((org) => {
      const matchesSearch =
        org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        org.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (org.contact_email && org.contact_email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (org.contact_phone && org.contact_phone.includes(searchTerm));

      if (!matchesSearch) return false;

      if (statusFilter === "all") return !org.is_archived;
      if (statusFilter === "archived") return !!org.is_archived;
      return org.deal_status === statusFilter && !org.is_archived;
    });
  }, [organizations, searchTerm, statusFilter]);

  const handleActivate = (orgId: string, orgName: string) => {
    if (!window.confirm(`Activate "${orgName}" deal? This will immediately enable their live tournament subdomain.`)) return;

    setActionOrgId(orgId);
    startTransition(async () => {
      try {
        await updateOrgDealStatus(orgId, "active");
      } catch (err: any) {
        alert("Activation failed: " + (err?.message || "Error"));
      } finally {
        setActionOrgId(null);
      }
    });
  };

  const handleDelete = (orgId: string, orgName: string) => {
    if (!window.confirm(`PERMANENTLY DELETE "${orgName}"?\n\nThis will completely delete this organization, wallets, and configurations from the database. This action CANNOT be undone.`)) return;

    setActionOrgId(orgId);
    startTransition(async () => {
      try {
        await deleteOrganizationPermanently(orgId);
      } catch (err: any) {
        alert("Deletion failed: " + (err?.message || "Error"));
      } finally {
        setActionOrgId(null);
      }
    });
  };

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Pending Applications Highlight Box */}
      {pendingOrgs.length > 0 && (
        <div className="p-5 rounded-2xl border-2 border-yellow-500/30 bg-gradient-to-r from-yellow-950/20 via-zinc-950 to-zinc-950 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400 animate-pulse" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-yellow-400 font-mono flex items-center gap-2">
                <Clock className="h-4 w-4" /> Pending Applications Awaiting Review ({pendingOrgs.length})
              </h3>
            </div>
            <span className="text-[11px] text-zinc-400 font-mono">
              Submitted from org.skullbreaker.in
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {pendingOrgs.map((org) => (
              <div
                key={org.id}
                className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/80 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white leading-tight">
                      {org.name}
                    </h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                      Pending
                    </span>
                  </div>
                  <p className="text-xs font-mono text-brand">
                    {org.slug}.skullbreaker.in
                  </p>
                  <div className="space-y-0.5 text-[11px] text-zinc-400">
                    {org.contact_email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="h-3 w-3 text-zinc-500 shrink-0" />
                        <span className="truncate">{org.contact_email}</span>
                      </div>
                    )}
                    {org.contact_phone && (
                      <div className="flex items-center gap-1.5 font-mono text-emerald-400">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span>{org.contact_phone}</span>
                      </div>
                    )}
                  </div>
                  {org.deal_notes && (
                    <p className="text-[11px] text-zinc-400 bg-zinc-950 p-2 rounded border border-zinc-800/80 line-clamp-2">
                      {org.deal_notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                  <Button
                    size="sm"
                    disabled={isPending && actionOrgId === org.id}
                    onClick={() => handleActivate(org.id, org.name)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] h-8 rounded-lg gap-1 shadow"
                  >
                    {isPending && actionOrgId === org.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <CheckCircle className="h-3.5 w-3.5" />
                    )}
                    Activate
                  </Button>
                  <Link href={`/admin/deals/${org.id}`}>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-zinc-700 bg-zinc-800 text-zinc-200 hover:text-white text-[11px] h-8 rounded-lg"
                    >
                      Review
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    disabled={isPending && actionOrgId === org.id}
                    onClick={() => handleDelete(org.id, org.name)}
                    className="bg-red-950/60 hover:bg-red-900 text-red-400 border border-red-900/50 h-8 px-2.5 rounded-lg"
                    title="Delete permanently"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search by org name, slug, email, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-zinc-950 border-zinc-800 text-xs text-white placeholder-zinc-600 font-mono h-10 rounded-xl"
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
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-colors ${
                statusFilter === st
                  ? "bg-brand text-white shadow-md shadow-brand/20"
                  : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orgs Table */}
      <div className="glass-card overflow-hidden border border-zinc-800 rounded-2xl shadow-xl">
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
                <tr className="border-b border-zinc-800 bg-zinc-950/80 text-xs uppercase tracking-wider text-zinc-400 font-mono">
                  <th className="p-4">Organization</th>
                  <th className="p-4">Subdomain</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Tournaments</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-sans text-xs">
                {filteredOrgs.map((org) => {
                  const tourneyCount = org.tournaments?.length || 0;
                  const isProcessing = isPending && actionOrgId === org.id;

                  return (
                    <tr key={org.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-brand flex-shrink-0 overflow-hidden shadow-sm">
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
                            {org.deal_notes && (
                              <p className="text-[10px] text-zinc-400 font-mono mt-0.5 line-clamp-1 max-w-[200px]" title={org.deal_notes}>
                                {org.deal_notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="p-4 font-mono text-xs text-zinc-300">
                        <span className="bg-zinc-900 px-2 py-1 rounded-lg border border-zinc-800 text-brand">
                          {org.slug}
                        </span>
                      </td>

                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase font-mono tracking-wider ${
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

                      <td className="p-4 text-zinc-300 text-[11px]">
                        <div className="space-y-0.5">
                          {org.contact_email && (
                            <div className="flex items-center gap-1 font-mono text-zinc-400">
                              <Mail className="h-3 w-3 text-zinc-500" />
                              <span>{org.contact_email}</span>
                            </div>
                          )}
                          {org.contact_phone && (
                            <div className="flex items-center gap-1 font-mono text-emerald-400">
                              <Phone className="h-3 w-3" />
                              <span>{org.contact_phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="p-4 text-zinc-300 font-mono text-xs">
                        <span className="flex items-center gap-1.5">
                          <Trophy className="h-3.5 w-3.5 text-zinc-500" />
                          {tourneyCount} Events
                        </span>
                      </td>

                      <td className="p-4 text-[11px] text-zinc-500 font-mono">
                        {org.created_at ? new Date(org.created_at).toLocaleDateString() : "—"}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {org.deal_status === "pending" && !org.is_archived && (
                            <Button
                              size="sm"
                              disabled={isProcessing}
                              onClick={() => handleActivate(org.id, org.name)}
                              className="h-8 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold rounded-lg shadow-sm gap-1"
                              title="Activate deal immediately"
                            >
                              <CheckCircle className="h-3 w-3" /> Activate
                            </Button>
                          )}

                          <Link href={`/o/${org.slug}`} target="_blank">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2 text-zinc-400 hover:text-white rounded-lg"
                              title="View Public Site"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>

                          <Link href={`/admin/deals/${org.id}`}>
                            <Button
                              size="sm"
                              className="h-8 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-bold uppercase tracking-wider text-[10px] rounded-lg"
                            >
                              Manage
                            </Button>
                          </Link>

                          <Button
                            size="sm"
                            disabled={isProcessing}
                            onClick={() => handleDelete(org.id, org.name)}
                            className="h-8 px-2 bg-red-950/40 hover:bg-red-900 text-red-400 border border-red-900/40 rounded-lg"
                            title="Delete organization completely"
                          >
                            {isProcessing ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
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
