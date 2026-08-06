import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { Building2, Plus, Users, Trophy, ExternalLink, CheckCircle, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Organization } from "@/types/org";

export const dynamic = "force-dynamic";

export default async function AdminDealsPage() {
  const supabase = createServiceClient();

  const { data: orgs, error } = await supabase
    .from("organizations")
    .select(`
      *,
      tournaments (id)
    `)
    .order("created_at", { ascending: false });

  const orgList = (orgs || []) as (Organization & { tournaments?: { id: string }[] })[];

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
            <Building2 className="h-8 w-8 text-brand" />
            Organization Deals
          </h1>
          <p className="text-zinc-400 font-sans mt-1">
            Manage tenant organizations, white-label deals, and access permissions.
          </p>
        </div>
        <Link href="/admin/deals/new">
          <Button className="bg-brand text-white hover:bg-brand/90 font-bold uppercase tracking-wider gap-2">
            <Plus className="h-4 w-4" /> Create New Deal
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <div className="glass-card p-5 border-t-4 border-t-brand">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Total Organizations</p>
          <h3 className="text-3xl font-bold text-white mt-1">{orgList.length}</h3>
        </div>
        <div className="glass-card p-5 border-t-4 border-t-emerald-500">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Active Deals</p>
          <h3 className="text-3xl font-bold text-emerald-400 mt-1">
            {orgList.filter(o => o.deal_status === "active").length}
          </h3>
        </div>
        <div className="glass-card p-5 border-t-4 border-t-yellow-500">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Pending Approval</p>
          <h3 className="text-3xl font-bold text-yellow-400 mt-1">
            {orgList.filter(o => o.deal_status === "pending").length}
          </h3>
        </div>
      </div>

      {/* Orgs Table */}
      <div className="glass-card overflow-hidden border border-zinc-800 rounded-xl">
        {orgList.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Building2 className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-1">No Organization Deals Yet</h3>
            <p className="text-zinc-500 font-sans mb-6">Create your first white-label deal for a partner organization.</p>
            <Link href="/admin/deals/new">
              <Button className="bg-brand text-white font-bold uppercase tracking-wider">
                Create First Deal
              </Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase tracking-wider text-zinc-400 font-mono">
                  <th className="p-4">Organization</th>
                  <th className="p-4">Slug / Domain</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Tournaments</th>
                  <th className="p-4">Created</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-sans">
                {orgList.map((org) => {
                  const tourneyCount = org.tournaments?.length || 0;
                  return (
                    <tr key={org.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-brand flex-shrink-0 overflow-hidden">
                            {org.logo_url ? (
                              <img src={org.logo_url} alt={org.name} className="h-full w-full object-cover" />
                            ) : (
                              org.name.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-base leading-tight">{org.name}</h4>
                            {org.contact_email && (
                              <p className="text-xs text-zinc-500 font-mono">{org.contact_email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-mono text-sm text-zinc-300">
                        <span className="bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
                          {org.slug}.skullbreaker.in
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                          org.deal_status === "active" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                          org.deal_status === "pending" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
                          org.deal_status === "suspended" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                          "bg-zinc-800 text-zinc-400"
                        }`}>
                          {org.deal_status === "active" && <CheckCircle className="h-3 w-3" />}
                          {org.deal_status === "pending" && <Clock className="h-3 w-3" />}
                          {org.deal_status === "suspended" && <XCircle className="h-3 w-3" />}
                          {org.deal_status}
                        </span>
                      </td>
                      <td className="p-4 text-zinc-300 font-mono text-sm">
                        <span className="flex items-center gap-1">
                          <Trophy className="h-3.5 w-3.5 text-zinc-500" />
                          {tourneyCount}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-zinc-500 font-mono">
                        {new Date(org.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/o/${org.slug}`} target="_blank">
                            <Button size="sm" variant="ghost" className="h-8 px-2 text-zinc-400 hover:text-white" title="View Org Public Site">
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/admin/deals/${org.id}`}>
                            <Button size="sm" className="h-8 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 font-bold uppercase tracking-wider text-xs">
                              Manage Deal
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
