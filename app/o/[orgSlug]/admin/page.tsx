import Link from "next/link";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { Trophy, Users, ShieldCheck, Plus, ArrowRight, ExternalLink, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrgOnboardingChecklist } from "@/components/org/org-onboarding-checklist";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgAdminDashboardPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);
  const org = adminCtx.org!;

  const supabase = createServiceClient();

  // Fetch org tournaments
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("*")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  const tournamentList = tournaments || [];
  const tournamentIds = tournamentList.map(t => t.id);

  // Fetch wallet balance
  const { data: walletData } = await supabase
    .from("org_wallets")
    .select("tournament_credits, total_credits_used")
    .eq("org_id", org.id)
    .maybeSingle();

  const walletCredits = walletData?.tournament_credits ?? 0;
  const creditsUsed = walletData?.total_credits_used ?? 0;

  // Fetch teams registered for this org's tournaments
  let teamsCount = 0;
  let pendingVerificationsCount = 0;
  let recentTeams: any[] = [];

  if (tournamentIds.length > 0) {
    const [allTeamsRes, pendingTeamsRes, recentTeamsRes] = await Promise.all([
      supabase.from("tournament_teams").select("*", { count: "exact", head: true }).in("tournament_id", tournamentIds),
      supabase.from("tournament_teams").select("*", { count: "exact", head: true }).in("tournament_id", tournamentIds).eq("payment_status", "pending"),
      supabase.from("tournament_teams").select("id, team_name, payment_status, created_at, tournament_id").in("tournament_id", tournamentIds).order("created_at", { ascending: false }).limit(5),
    ]);

    teamsCount = allTeamsRes.count || 0;
    pendingVerificationsCount = pendingTeamsRes.count || 0;
    recentTeams = recentTeamsRes.data || [];
  }

  // Fetch staff count for checklist
  const { count: staffCount } = await supabase
    .from("org_admin_roles")
    .select("*", { count: "exact", head: true })
    .eq("org_id", org.id);

  const primaryColor = org.primary_color || "#ef4444";

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
            Dashboard Overview
          </h1>
          <p className="text-zinc-400 font-sans mt-1 text-sm">
            Operations center for <span className="font-bold text-white">{org.name}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/o/${orgSlug}/admin/tournaments/new`}>
            <Button 
              className="text-white font-bold uppercase tracking-wider text-xs gap-2"
              style={{ backgroundColor: primaryColor }}
            >
              <Plus className="h-4 w-4" /> Create Tournament
            </Button>
          </Link>
        </div>
      </div>

      {/* Onboarding / Setup Checklist */}
      <OrgOnboardingChecklist
        orgSlug={orgSlug}
        orgName={org.name}
        primaryColor={primaryColor}
        hasLogo={!!org.logo_url}
        hasPaymentSetup={!!(org.payment_upi_id || org.payment_qr_url)}
        hasTournament={tournamentList.length > 0}
        hasCustomPolicies={false}
        hasTeamMembers={(staffCount || 0) > 1}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <div className="glass-card p-6 border-t-4" style={{ borderTopColor: primaryColor }}>
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">My Tournaments</p>
            <Trophy className="h-5 w-5 text-zinc-400" />
          </div>
          <h3 className="text-3xl font-bold text-white">{tournamentList.length}</h3>
        </div>

        <div className="glass-card p-6 border-t-4 border-t-blue-500">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Total Teams Registered</p>
            <Users className="h-5 w-5 text-blue-500" />
          </div>
          <h3 className="text-3xl font-bold text-white">{teamsCount}</h3>
        </div>

        <div className="glass-card p-6 border-t-4 border-t-yellow-500">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Pending Verifications</p>
            <ShieldCheck className="h-5 w-5 text-yellow-500" />
          </div>
          <h3 className="text-3xl font-bold text-white">{pendingVerificationsCount}</h3>
          {pendingVerificationsCount > 0 && (
            <Link href={`/o/${orgSlug}/admin/verify`} className="text-xs text-yellow-400 font-mono mt-2 inline-block hover:underline">
              Review payments →
            </Link>
          )}
        </div>

        <div className="glass-card p-6 border-t-4 border-t-emerald-500">
          <div className="flex justify-between items-start mb-2">
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Tournament Credits</p>
            <CreditCard className="h-5 w-5 text-emerald-500" />
          </div>
          <h3 className="text-3xl font-bold text-white">{walletCredits}</h3>
          <p className="text-[11px] text-zinc-500 font-mono mt-1">{creditsUsed} used total</p>
          {walletCredits <= 1 && (
            <Link href={`/o/${orgSlug}/admin/billing`} className="text-xs text-emerald-400 font-mono mt-2 inline-block hover:underline">
              {walletCredits === 0 ? "Buy credits →" : "Top up →"}
            </Link>
          )}
        </div>
      </div>

      {/* Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tournaments List */}
        <div className="glass-card p-6 border border-zinc-800 rounded-xl">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-zinc-800">
            <h2 className="text-lg font-bold uppercase text-white tracking-widest">Active Tournaments</h2>
            <Link href={`/o/${orgSlug}/admin/tournaments`} className="text-xs text-zinc-400 hover:text-white font-mono flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {tournamentList.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-zinc-500 text-sm font-sans mb-4">No tournaments created yet.</p>
              <Link href={`/o/${orgSlug}/admin/tournaments/new`}>
                <Button size="sm" className="bg-zinc-900 border border-zinc-700 text-white font-bold uppercase tracking-wider text-xs">
                  Create First Tournament
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {tournamentList.slice(0, 5).map((t) => (
                <div key={t.id} className="p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/80 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">{t.name}</h4>
                    <p className="text-xs text-zinc-500 font-mono">
                      Game: {t.game} · Fee: ₹{t.entry_fee}
                    </p>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded tracking-wider ${
                    t.status === 'registration' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-400'
                  }`}>
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Registrations */}
        <div className="glass-card p-6 border border-zinc-800 rounded-xl">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-zinc-800">
            <h2 className="text-lg font-bold uppercase text-white tracking-widest">Recent Team Registrations</h2>
            {pendingVerificationsCount > 0 && (
              <Link href={`/o/${orgSlug}/admin/verify`} className="text-xs text-yellow-400 font-mono flex items-center gap-1">
                Verify ({pendingVerificationsCount}) <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          {recentTeams.length === 0 ? (
            <p className="text-zinc-500 text-sm text-center py-8 font-sans">No registrations recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {recentTeams.map((team: any) => (
                <div key={team.id} className="p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/80 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm">{team.team_name}</h4>
                    <p className="text-xs text-zinc-500 font-mono">
                      Registered: {new Date(team.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded tracking-wider ${
                    team.payment_status === 'verified' ? 'bg-emerald-500/10 text-emerald-400' :
                    team.payment_status === 'rejected' ? 'bg-red-500/10 text-red-400' :
                    'bg-yellow-500/10 text-yellow-400'
                  }`}>
                    {team.payment_status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
