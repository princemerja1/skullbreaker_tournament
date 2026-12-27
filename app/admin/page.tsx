import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { Building2, Trophy, IndianRupee, Activity, ExternalLink, Sparkles } from "lucide-react";
import { PlatformUpiSettings } from "@/components/admin/platform-upi-settings";
import { AdminAnalyticsKpiGrid } from "@/components/admin/analytics/admin-analytics-kpi-grid";
import { RevenueFunnelCard } from "@/components/admin/analytics/revenue-funnel-card";
import { OrgLeaderboardCard, type OrgLeaderboardItem } from "@/components/admin/analytics/org-leaderboard-card";
import { PlatformIntegrityCard } from "@/components/admin/analytics/platform-integrity-card";
import { formatCurrency } from "@/lib/utils";
import { filterSpouralTournaments } from "@/lib/tournament-scope";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const supabase = createServiceClient();

  const [
    tournamentsRes,
    allTeamsRes,
    orgsRes,
    walletsRes,
    creditTxRes,
    bannedRes,
    matchesRes,
    recentRegistrationsRes,
    recentMatchesRes,
    upiContentRes,
  ] = await Promise.all([
    supabase
      .from("tournaments")
      .select("id, name, slug, game, entry_fee, org_id, status, point_system, created_at"),
    supabase
      .from("tournament_teams")
      .select("id, tournament_id, payment_status, is_disqualified, created_at"),
    supabase
      .from("organizations")
      .select("id, name, slug, deal_status, is_archived, features, created_at"),
    supabase
      .from("org_wallets")
      .select("org_id, tournament_credits, total_credits_purchased, total_credits_used"),
    supabase
      .from("org_credit_transactions")
      .select("id, org_id, type, amount_inr, status, created_at"),
    supabase
      .from("banned_entities")
      .select("id, is_active"),
    supabase
      .from("tournament_matches")
      .select("id, tournament_id, status"),
    supabase
      .from("tournament_teams")
      .select("id, tournament_id, team_name, payment_status, created_at, tournaments(name, slug, point_system)")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("tournament_matches")
      .select("id, tournament_id, round_name, map_name, status, scheduled_time, created_at, tournaments(name, slug, point_system)")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-upi-id")
      .maybeSingle(),
  ]);

  const tournaments = filterSpouralTournaments(tournamentsRes.data || []);
  const scopedTournamentIds = new Set(tournaments.map((t) => t.id));
  const teams = (allTeamsRes.data || []).filter((t) => scopedTournamentIds.has(t.tournament_id));
  const orgs = orgsRes.data || [];
  const wallets = walletsRes.data || [];
  const creditTx = creditTxRes.data || [];
  const bannedEntities = bannedRes.data || [];
  const matches = (matchesRes.data || []).filter((m) => scopedTournamentIds.has(m.tournament_id));
  const recentRegistrations = (recentRegistrationsRes.data || [])
    .filter((t: any) => scopedTournamentIds.has(t.tournament_id))
    .slice(0, 6);
  const recentMatches = (recentMatchesRes.data || [])
    .filter((m: any) => scopedTournamentIds.has(m.tournament_id))
    .slice(0, 6);
  const platformUpiId = upiContentRes?.data?.content || "princemerja@yesfam";

  // Calculations
  const verifiedTeams = teams.filter((t) => t.payment_status === "verified");
  const pendingTeams = teams.filter((t) => t.payment_status === "pending");
  const rejectedTeams = teams.filter((t) => t.payment_status === "rejected");
  const dqTeams = teams.filter((t) => t.is_disqualified);

  // Gross Volume across verified teams
  const tourneyFeeMap = new Map(tournaments.map((t) => [t.id, t.entry_fee || 0]));
  const tourneyOrgMap = new Map(tournaments.map((t) => [t.id, t.org_id]));
  const tourneyGameMap = new Map(tournaments.map((t) => [t.id, t.game || "Other"]));

  let grossVolume = 0;
  verifiedTeams.forEach((t) => {
    grossVolume += tourneyFeeMap.get(t.tournament_id) || 0;
  });

  // Prepaid packs revenue (completed topups)
  let prepaidRevenue = 0;
  creditTx.forEach((tx) => {
    if (tx.status === "completed" && tx.type === "topup") {
      prepaidRevenue += Number(tx.amount_inr) || 0;
    }
  });

  // Wallet credits in circulation
  let walletCreditsInCirculation = 0;
  wallets.forEach((w) => {
    walletCreditsInCirculation += w.tournament_credits || 0;
  });

  // Active Orgs
  const activeOrgs = orgs.filter((o) => o.deal_status === "active" && !o.is_archived);
  const obsEnabledOrgs = orgs.filter((o) => (o.features as any)?.obs_overlays);

  // Active Matches
  const activeMatchesCount = matches.filter((m) =>
    ["pending", "active", "live"].includes(m.status)
  ).length;

  // Core vs Org Tournaments
  const coreTournamentsCount = tournaments.filter((t) => !t.org_id).length;
  const orgTournamentsCount = tournaments.filter((t) => !!t.org_id).length;

  // Game Distribution stats
  const gameMap = new Map<string, { tourneys: number; teams: number; volume: number }>();
  tournaments.forEach((t) => {
    const g = (t.game || "Other").toUpperCase().trim();
    const cur = gameMap.get(g) || { tourneys: 0, teams: 0, volume: 0 };
    cur.tourneys += 1;
    gameMap.set(g, cur);
  });

  verifiedTeams.forEach((t) => {
    const g = (tourneyGameMap.get(t.tournament_id) || "Other").toUpperCase().trim();
    const cur = gameMap.get(g) || { tourneys: 0, teams: 0, volume: 0 };
    cur.teams += 1;
    cur.volume += tourneyFeeMap.get(t.tournament_id) || 0;
    gameMap.set(g, cur);
  });

  const totalGameVol = grossVolume > 0 ? grossVolume : 1;
  const gameStats = Array.from(gameMap.entries()).map(([game, data]) => ({
    game,
    tournamentsCount: data.tourneys,
    teamsCount: data.teams,
    grossVolume: data.volume,
    percentage: Math.round((data.volume / totalGameVol) * 100) || Math.round((data.tourneys / (tournaments.length || 1)) * 100),
  })).sort((a, b) => b.grossVolume - a.grossVolume);

  // Org Leaderboard items
  const walletMap = new Map(wallets.map((w) => [w.org_id, w]));
  const orgLeaderboard: OrgLeaderboardItem[] = orgs.map((o) => {
    const orgTourneys = tournaments.filter((t) => t.org_id === o.id);
    const orgTourneyIds = new Set(orgTourneys.map((t) => t.id));
    const orgVerifiedTeams = verifiedTeams.filter((t) => orgTourneyIds.has(t.tournament_id));
    let orgGross = 0;
    orgVerifiedTeams.forEach((t) => {
      orgGross += tourneyFeeMap.get(t.tournament_id) || 0;
    });
    const w = walletMap.get(o.id);

    return {
      id: o.id,
      name: o.name,
      slug: o.slug,
      dealStatus: o.deal_status,
      tournamentsCount: orgTourneys.length,
      verifiedTeamsCount: orgVerifiedTeams.length,
      grossVolume: orgGross,
      availableCredits: w?.tournament_credits ?? 0,
      totalPurchasedCredits: w?.total_credits_purchased ?? 0,
    };
  });

  return (
    <div className="p-6 md:p-10 space-y-8 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-brand/10 border border-brand/30 text-brand text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded">
              Super Admin Operations Center
            </span>
          </div>
          <h1 className="text-3xl font-extrabold uppercase text-white tracking-tight">
            Platform Analytics & Command Dashboard
          </h1>
          <p className="text-zinc-400 font-sans text-xs sm:text-sm">
            Live metrics across core championships, partner organizations, and ecosystem transactions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/deals">
            <button className="px-4 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white hover:border-zinc-700 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-purple-400" /> Manage {orgs.length} Partner Orgs
            </button>
          </Link>
          <Link href="/admin/verify">
            <button className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-brand/20 flex items-center gap-1.5">
              <Activity className="h-4 w-4" /> Verify Queue ({pendingTeams.length})
            </button>
          </Link>
        </div>
      </div>

      {/* Pending Org Applications Quick Alert Banner */}
      {orgs.filter((o) => o.deal_status === "pending" && !o.is_archived).length > 0 && (
        <div className="p-4 rounded-xl border border-yellow-500/30 bg-yellow-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-yellow-400 animate-pulse shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                {orgs.filter((o) => o.deal_status === "pending" && !o.is_archived).length} New Organization Application(s) Awaiting Review
              </h4>
              <p className="text-xs text-zinc-400">
                New organizer applications have been submitted from org.charusat.ac.in and are pending your review/activation.
              </p>
            </div>
          </div>
          <Link href="/admin/deals" className="shrink-0 w-full sm:w-auto">
            <button className="w-full sm:w-auto px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold uppercase tracking-wider rounded-lg shadow font-mono">
              Review Applications →
            </button>
          </Link>
        </div>
      )}

      {/* 1. Global Multi-KPI Grid */}
      <AdminAnalyticsKpiGrid
        grossVolume={grossVolume}
        prepaidRevenue={prepaidRevenue}
        totalVerifiedTeams={verifiedTeams.length}
        totalPendingTeams={pendingTeams.length}
        totalRejectedTeams={rejectedTeams.length}
        totalTournaments={tournaments.length}
        activeOrgsCount={activeOrgs.length}
        totalOrgsCount={orgs.length}
        activeMatchesCount={activeMatchesCount}
        walletCreditsInCirculation={walletCreditsInCirculation}
      />

      {/* 2. Conversion Funnel & Game Distribution Matrix */}
      <RevenueFunnelCard
        totalRegistrations={teams.length}
        verifiedCount={verifiedTeams.length}
        pendingCount={pendingTeams.length}
        rejectedCount={rejectedTeams.length}
        gameStats={gameStats}
        coreTournamentsCount={coreTournamentsCount}
        orgTournamentsCount={orgTournamentsCount}
      />

      {/* 3. Partner Organizations Leaderboard */}
      <OrgLeaderboardCard orgs={orgLeaderboard} />

      {/* 4. Platform Integrity & Backlog */}
      <PlatformIntegrityCard
        bannedEntitiesCount={bannedEntities.filter((b) => b.is_active).length}
        pendingVerificationsCount={pendingTeams.length}
        totalDisqualifiedTeamsCount={dqTeams.length}
        obsEnabledOrgsCount={obsEnabledOrgs.length}
        totalOrgsCount={orgs.length}
      />

      {/* 5. Platform Payment UPI Settings */}
      <div>
        <PlatformUpiSettings initialUpiId={platformUpiId} />
      </div>

      {/* 6. Recent Registrations & Matches Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <div className="glass-card p-6 border border-zinc-800 rounded-xl">
          <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
            <h2 className="text-sm font-bold uppercase text-white tracking-widest">
              Recent Registrations
            </h2>
            <Link href="/admin/verify" className="text-xs font-mono text-brand hover:underline">
              View All →
            </Link>
          </div>
          {recentRegistrations.length > 0 ? (
            <div className="space-y-3">
              {recentRegistrations.map((team: any) => (
                <div
                  key={team.id}
                  className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm">{team.team_name}</h4>
                    <p className="text-xs text-zinc-500 font-mono">
                      {(team.tournaments as any)?.name || "Tournament"}
                    </p>
                  </div>
                  <div>
                    <span
                      className={`text-[10px] uppercase font-bold font-mono px-2 py-0.5 rounded tracking-wider border ${
                        team.payment_status === "verified"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : team.payment_status === "rejected"
                          ? "bg-red-500/10 text-red-400 border-red-500/30"
                          : "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                      }`}
                    >
                      {team.payment_status || "pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans text-xs text-center py-6">
              No recent registrations.
            </p>
          )}
        </div>

        {/* Recent Matches */}
        <div className="glass-card p-6 border border-zinc-800 rounded-xl">
          <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
            <h2 className="text-sm font-bold uppercase text-white tracking-widest">
              Upcoming / Recent Matches
            </h2>
            <Link href="/admin/matches" className="text-xs font-mono text-brand hover:underline">
              View All →
            </Link>
          </div>
          {recentMatches.length > 0 ? (
            <div className="space-y-3">
              {recentMatches.map((match: any) => (
                <div
                  key={match.id}
                  className="flex items-center justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800/50"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm">
                      {(match.tournaments as any)?.name || "Tournament"}
                      {match.round_name || match.map_name
                        ? ` - ${match.round_name || match.map_name}`
                        : ""}
                    </h4>
                    <p className="text-xs text-zinc-500 font-mono">
                      {match.scheduled_time
                        ? `${new Date(match.scheduled_time).toLocaleDateString()} @ ${new Date(
                            match.scheduled_time
                          ).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                        : "Time TBA"}
                    </p>
                  </div>
                  <div>
                    <span
                      className={`text-[10px] uppercase font-bold font-mono px-2 py-0.5 rounded tracking-wider border ${
                        match.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : match.status === "live" || match.status === "active"
                          ? "bg-red-500/10 text-red-400 border-red-500/30"
                          : "bg-zinc-800 text-zinc-400 border-zinc-700"
                      }`}
                    >
                      {match.status || "pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-zinc-500 font-sans text-xs text-center py-6">
              No matches scheduled.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
