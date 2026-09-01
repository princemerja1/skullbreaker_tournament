import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { Building2, Plus, Users, Trophy, IndianRupee, CheckCircle, Clock, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DealsManagementTable } from "@/components/admin/deals/deals-management-table";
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

  const activeOrgs = orgList.filter((o) => o.deal_status === "active" && !o.is_archived);
  const pendingOrgs = orgList.filter((o) => o.deal_status === "pending" && !o.is_archived);
  const totalTourneys = orgList.reduce((acc, o) => acc + (o.tournaments?.length || 0), 0);

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
            <Building2 className="h-8 w-8 text-brand" />
            Organization Deals
          </h1>
          <p className="text-zinc-400 font-sans mt-1 text-sm">
            Manage multi-tenant partner deals, quotas, custom domains, and platform entitlements.
          </p>
        </div>
        <Link href="/admin/deals/new">
          <Button className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider gap-2 text-xs">
            <Plus className="h-4 w-4" /> Create New Deal
          </Button>
        </Link>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 border-t-4 border-t-brand rounded-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 font-mono">
            Total Organizations
          </p>
          <h3 className="text-3xl font-bold text-white mt-1 font-mono">{orgList.length}</h3>
          <p className="text-[10px] text-zinc-500 font-mono mt-1">Configured partner tenants</p>
        </div>

        <div className="glass-card p-5 border-t-4 border-t-emerald-500 rounded-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 font-mono">
            Active Deals
          </p>
          <h3 className="text-3xl font-bold text-emerald-400 mt-1 font-mono">
            {activeOrgs.length}
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono mt-1">Full operational access</p>
        </div>

        <div className="glass-card p-5 border-t-4 border-t-yellow-500 rounded-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 font-mono">
            Pending Approval
          </p>
          <h3 className="text-3xl font-bold text-yellow-400 mt-1 font-mono">
            {pendingOrgs.length}
          </h3>
          <p className="text-[10px] text-zinc-500 font-mono mt-1">Awaiting verification</p>
        </div>

        <div className="glass-card p-5 border-t-4 border-t-blue-500 rounded-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 font-mono">
            Org Tournaments
          </p>
          <h3 className="text-3xl font-bold text-blue-400 mt-1 font-mono">{totalTourneys}</h3>
          <p className="text-[10px] text-zinc-500 font-mono mt-1">Hosted across all tenants</p>
        </div>
      </div>

      {/* Orgs Management Table with Filters */}
      <DealsManagementTable organizations={orgList} />
    </div>
  );
}
