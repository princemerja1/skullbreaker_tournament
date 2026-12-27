import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Shield,
  Trophy,
  UserPlus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Activity,
  Sliders,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  updateOrgDealStatus,
  updateOrgDealDetails,
  addOrgAdminUser,
  removeOrgAdminUser,
  reassignTournamentOrg,
} from "@/app/actions/deals";
import { GenerateResetLinkButton } from "@/components/admin/generate-reset-link-button";
import { OrgStatsCard } from "@/components/admin/deals/org-stats-card";
import { OrgQuotasForm } from "@/components/admin/deals/org-quotas-form";
import { OrgAuditViewer } from "@/components/admin/deals/org-audit-viewer";
import { OrgPoliciesOverview } from "@/components/admin/deals/org-policies-overview";
import { OrgDangerZone } from "@/components/admin/deals/org-danger-zone";
import { OrgWalletAdminCard } from "@/components/admin/deals/org-wallet-admin-card";
import type { Organization, DealStatus, OrgAuditLog, OrgWallet, OrgCreditTransaction } from "@/types/org";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgId: string }>;
}

export default async function AdminDealDetailPage({ params }: Props) {
  const { orgId } = await params;
  const supabase = createServiceClient();

  const [orgRes, rolesRes, tournamentsRes, policiesRes, auditLogsRes, walletRes, creditTxRes] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", orgId).single(),
    supabase.from("org_admin_roles").select("*").eq("org_id", orgId),
    supabase
      .from("tournaments")
      .select("id, name, slug, status, game, entry_fee, start_date, created_at")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    supabase
      .from("org_policies")
      .select("policy_type, use_custom, title, updated_at")
      .eq("org_id", orgId),
    supabase
      .from("org_audit_log")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("org_wallets")
      .select("*")
      .eq("org_id", orgId)
      .maybeSingle(),
    supabase
      .from("org_credit_transactions")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
  ]);

  if (orgRes.error || !orgRes.data) {
    notFound();
  }

  const org = orgRes.data as Organization;
  const roles = rolesRes.data || [];
  const tournaments = tournamentsRes.data || [];
  const policies = policiesRes.data || [];
  const auditLogs = (auditLogsRes.data || []) as OrgAuditLog[];
  const wallet = (walletRes.data as OrgWallet) || null;
  const creditTransactions = (creditTxRes.data as OrgCreditTransaction[]) || [];

  // Fetch financial & registration metrics across all tournaments for this org
  const tourneyIds = tournaments.map((t) => t.id);
  let totalTeamsCount = 0;
  let verifiedTeamsCount = 0;
  let totalGrossVolume = 0;

  if (tourneyIds.length > 0) {
    const { data: teamsData } = await supabase
      .from("tournament_teams")
      .select("id, tournament_id, payment_status")
      .in("tournament_id", tourneyIds);

    const tourneyFeeMap = new Map(tournaments.map((t) => [t.id, t.entry_fee || 0]));

    if (teamsData) {
      totalTeamsCount = teamsData.length;
      for (const team of teamsData) {
        if (team.payment_status === "verified") {
          verifiedTeamsCount++;
          totalGrossVolume += tourneyFeeMap.get(team.tournament_id) || 0;
        }
      }
    }
  }

  // Get emails for admin users
  const { data: usersData } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const userMap = new Map(usersData?.users.map((u) => [u.id, u.email]) || []);
  const userEmailMap: Record<string, string> = {};
  usersData?.users.forEach((u) => {
    if (u.email) userEmailMap[u.id] = u.email;
  });

  async function handleStatusChange(formData: FormData) {
    "use server";
    const status = formData.get("status") as DealStatus;
    await updateOrgDealStatus(orgId, status);
  }

  async function handleAddUser(formData: FormData) {
    "use server";
    const email = formData.get("email") as string;
    const role = (formData.get("role") as any) || "org_admin";
    await addOrgAdminUser(orgId, email, role);
  }

  async function handleRemoveUser(formData: FormData) {
    "use server";
    const roleId = formData.get("role_id") as string;
    await removeOrgAdminUser(roleId, orgId);
  }

  const activeTournamentsCount = tournaments.filter(
    (t) => t.status === "registration" || t.status === "active"
  ).length;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto font-sans space-y-8">
      {/* Top Header */}
      <div>
        <Link
          href="/admin/deals"
          className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-mono mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Deals
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center font-bold text-xl text-brand overflow-hidden shadow-lg shrink-0">
              {org.logo_url ? (
                <img src={org.logo_url} alt={org.name} className="h-full w-full object-cover" />
              ) : (
                org.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-widest text-white">
                  {org.name}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded text-xs font-bold uppercase tracking-wider font-mono ${
                    org.is_archived
                      ? "bg-zinc-800 text-zinc-400 border border-zinc-700"
                      : org.deal_status === "active"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                      : org.deal_status === "pending"
                      ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/30"
                      : "bg-red-500/10 text-red-400 border border-red-500/30"
                  }`}
                >
                  {org.is_archived ? "Archived" : org.deal_status}
                </span>
              </div>
              <p className="text-zinc-400 font-mono text-xs mt-1">
                Subdomain: <span className="text-brand font-bold">{org.slug}.charusat.ac.in</span>{" "}
                (Path: /o/{org.slug}/)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href={`/o/${org.slug}`} target="_blank">
              <Button
                variant="outline"
                className="border-zinc-800 text-zinc-300 hover:text-white gap-2 font-bold uppercase tracking-wider text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Public Site
              </Button>
            </Link>
            <Link href={`/o/${org.slug}/admin`} target="_blank">
              <Button className="bg-brand text-white hover:bg-brand/90 font-bold uppercase tracking-wider text-xs">
                Org Admin Portal →
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Summary Bar */}
      <OrgStatsCard
        tournamentsCount={tournaments.length}
        activeTournamentsCount={activeTournamentsCount}
        totalTeamsCount={totalTeamsCount}
        verifiedTeamsCount={verifiedTeamsCount}
        totalGrossVolume={totalGrossVolume}
        commissionRate={org.commission_rate}
      />

      {/* Main Tabs Navigation */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="bg-zinc-950 border border-zinc-800 p-1 flex overflow-x-auto scrollbar-none">
          <TabsTrigger
            value="overview"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <Building2 className="h-4 w-4" /> Overview & Branding
          </TabsTrigger>
          <TabsTrigger
            value="wallet"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <CreditCard className="h-4 w-4" /> Wallet & Credits ({wallet?.tournament_credits ?? 0})
          </TabsTrigger>
          <TabsTrigger
            value="quotas"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <Sliders className="h-4 w-4" /> Quotas & Contract
          </TabsTrigger>
          <TabsTrigger
            value="users"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <UserPlus className="h-4 w-4" /> Admin Team ({roles.length})
          </TabsTrigger>
          <TabsTrigger
            value="policies"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <FileText className="h-4 w-4" /> Policies
          </TabsTrigger>
          <TabsTrigger
            value="tournaments"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <Trophy className="h-4 w-4" /> Tournaments ({tournaments.length})
          </TabsTrigger>
          <TabsTrigger
            value="audit"
            className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold gap-2 py-2"
          >
            <Activity className="h-4 w-4" /> Audit Trail
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview & Branding */}
        <TabsContent value="overview" className="space-y-6">
          {/* Status Control */}
          <Card className="glass-card border-zinc-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base uppercase tracking-wider flex items-center gap-2">
                <Shield className="h-4 w-4 text-brand" /> Deal Activation Status
              </CardTitle>
              <CardDescription className="text-zinc-400 text-xs">
                Active deals allow organization admins to log in and manage tournaments.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form action={handleStatusChange} className="flex items-center gap-3">
                <select
                  name="status"
                  defaultValue={org.deal_status}
                  className="bg-zinc-950 border border-zinc-800 text-white rounded-md p-2 text-xs font-mono focus:border-brand"
                >
                  <option value="pending">Pending (Awaiting Confirmation)</option>
                  <option value="active">Active (Full Access Granted)</option>
                  <option value="suspended">Suspended (Access Disabled)</option>
                  <option value="expired">Expired (Deal Ended)</option>
                </select>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-brand text-white hover:bg-brand/90 font-bold uppercase tracking-wider text-xs"
                >
                  Update Status
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Org Details Form */}
          <Card className="glass-card border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white text-base uppercase tracking-wider">
                Organization Information & Branding
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form action={updateOrgDealDetails} className="space-y-4 font-sans">
                <input type="hidden" name="org_id" value={org.id} />

                {/* Org Logo Upload */}
                <div className="space-y-1.5 border-b border-zinc-800/80 pb-4">
                  <Label className="text-xs text-zinc-400">
                    Organization Logo (Super Admin Override)
                  </Label>
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center font-bold text-lg text-brand overflow-hidden flex-shrink-0">
                      {org.logo_url ? (
                        <img src={org.logo_url} alt={org.name} className="h-full w-full object-cover" />
                      ) : (
                        org.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <Input
                        id="logo_file"
                        name="logo_file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="bg-zinc-950 border-zinc-800 text-xs text-zinc-300"
                      />
                      <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                        PNG / JPG / WEBP under 5MB
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="name" className="text-xs text-zinc-400">
                      Org Name
                    </Label>
                    <Input
                      id="name"
                      name="name"
                      defaultValue={org.name}
                      className="bg-zinc-950 border-zinc-800 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tagline" className="text-xs text-zinc-400">
                      Tagline
                    </Label>
                    <Input
                      id="tagline"
                      name="tagline"
                      defaultValue={org.tagline || ""}
                      className="bg-zinc-950 border-zinc-800 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="contact_email" className="text-xs text-zinc-400">
                      Contact Email
                    </Label>
                    <Input
                      id="contact_email"
                      name="contact_email"
                      defaultValue={org.contact_email || ""}
                      className="bg-zinc-950 border-zinc-800 text-white text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="contact_phone" className="text-xs text-zinc-400">
                      Contact Phone
                    </Label>
                    <Input
                      id="contact_phone"
                      name="contact_phone"
                      defaultValue={org.contact_phone || ""}
                      className="bg-zinc-950 border-zinc-800 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="payment_upi_id" className="text-xs text-zinc-400">
                    Custom Payment UPI ID (For Org Tournaments QR Code)
                  </Label>
                  <Input
                    id="payment_upi_id"
                    name="payment_upi_id"
                    defaultValue={org.payment_upi_id || ""}
                    placeholder="orgname@upi"
                    className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="deal_notes" className="text-xs text-zinc-400">
                    Internal Deal Notes
                  </Label>
                  <textarea
                    id="deal_notes"
                    name="deal_notes"
                    rows={3}
                    defaultValue={org.deal_notes || ""}
                    className="w-full rounded-md bg-zinc-950 border border-zinc-800 text-white p-2.5 text-xs font-sans"
                  />
                </div>

                <Button
                  type="submit"
                  size="sm"
                  className="bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800 font-bold uppercase tracking-wider text-xs"
                >
                  Save Basic Details
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <OrgDangerZone
            orgId={org.id}
            orgName={org.name}
            isArchived={org.is_archived || false}
            tournamentsCount={tournaments.length}
          />
        </TabsContent>

        {/* Tab: Wallet & Credits */}
        <TabsContent value="wallet" className="space-y-6">
          <OrgWalletAdminCard
            orgId={org.id}
            wallet={wallet}
            transactions={creditTransactions}
          />
        </TabsContent>

        {/* Tab 2: Quotas & Contract */}
        <TabsContent value="quotas" className="space-y-6">
          <OrgQuotasForm
            orgId={org.id}
            features={org.features}
            dealExpiresAt={org.deal_expires_at}
            commissionRate={org.commission_rate}
            billingCycle={org.billing_cycle}
          />
        </TabsContent>

        {/* Tab 3: Admin Accounts */}
        <TabsContent value="users" className="space-y-6">
          <Card className="glass-card border-zinc-800">
            <CardHeader>
              <CardTitle className="text-white text-base uppercase tracking-wider flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-brand" /> Organization Admin Team
              </CardTitle>
              <CardDescription className="text-zinc-400 text-xs">
                Add existing CHARUSAT SPOURAL users as Org Owners or Admins.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={handleAddUser} className="flex flex-col sm:flex-row gap-2">
                <Input
                  name="email"
                  type="email"
                  required
                  placeholder="User Email address"
                  className="bg-zinc-950 border-zinc-800 text-white text-xs flex-1"
                />
                <select
                  name="role"
                  className="bg-zinc-950 border border-zinc-800 text-white rounded-md px-3 py-1.5 text-xs font-mono"
                >
                  <option value="org_owner">Org Owner</option>
                  <option value="org_admin">Org Admin</option>
                  <option value="org_moderator">Org Moderator</option>
                </select>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-brand text-white font-bold uppercase tracking-wider text-xs whitespace-nowrap"
                >
                  Add Team Member
                </Button>
              </form>

              <div className="divide-y divide-zinc-800/60 border border-zinc-800 rounded-lg overflow-hidden">
                {roles.length === 0 ? (
                  <p className="text-zinc-500 p-4 text-xs font-mono text-center">
                    No users assigned to this organization yet.
                  </p>
                ) : (
                  roles.map((roleItem: any) => {
                    const userEmail = userMap.get(roleItem.user_id) || roleItem.user_id;
                    return (
                      <div
                        key={roleItem.id}
                        className="p-3.5 flex items-center justify-between bg-zinc-950/40"
                      >
                        <div>
                          <p className="text-xs font-mono text-white">{userEmail}</p>
                          <span className="text-[10px] uppercase font-bold text-brand tracking-widest font-mono">
                            {roleItem.role}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <GenerateResetLinkButton orgId={org.id} email={userEmail} />
                          <form action={handleRemoveUser}>
                            <input type="hidden" name="role_id" value={roleItem.id} />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-zinc-500 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </form>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Policies Overview */}
        <TabsContent value="policies" className="space-y-6">
          <OrgPoliciesOverview orgSlug={org.slug} policies={policies} />
        </TabsContent>

        {/* Tab 5: Tournaments List */}
        <TabsContent value="tournaments" className="space-y-6">
          <Card className="glass-card border-zinc-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white text-base uppercase tracking-wider flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-brand" /> Hosted Tournaments ({tournaments.length})
                </CardTitle>
                <CardDescription className="text-zinc-400 text-xs">
                  Tournaments created by {org.name}.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {tournaments.length === 0 ? (
                <p className="text-zinc-500 text-xs font-mono text-center py-8">
                  No tournaments hosted yet.
                </p>
              ) : (
                <div className="divide-y divide-zinc-800/60 border border-zinc-800 rounded-lg overflow-hidden">
                  {tournaments.map((t: any) => (
                    <div
                      key={t.id}
                      className="p-3.5 bg-zinc-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-sm">{t.name}</h4>
                          <span
                            className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded font-mono ${
                              t.status === "registration"
                                ? "bg-brand/20 text-brand border border-brand/30"
                                : t.status === "active"
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-zinc-800 text-zinc-400"
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 font-mono mt-0.5">
                          Game: {t.game} • Fee: ₹{t.entry_fee}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link href={`/o/${org.slug}/tournaments/${t.slug}`} target="_blank">
                          <Button size="sm" variant="ghost" className="h-8 text-xs text-zinc-400 hover:text-white">
                            <ExternalLink className="h-3.5 w-3.5 mr-1" /> View
                          </Button>
                        </Link>
                        <Link href={`/admin/tournaments/${t.id}/edit`}>
                          <Button size="sm" className="h-8 bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 text-xs">
                            Edit
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Audit Trail */}
        <TabsContent value="audit" className="space-y-6">
          <OrgAuditViewer logs={auditLogs} userEmailMap={userEmailMap} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
