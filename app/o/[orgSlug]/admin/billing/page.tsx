import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { OrgBillingClient } from "@/components/org/billing/org-billing-client";
import { CreditCard } from "lucide-react";
import type { OrgWallet, OrgCreditTransaction, PrepaidPlan } from "@/types/org";

export const dynamic = "force-dynamic";

export const CANONICAL_PREPAID_PLANS: PrepaidPlan[] = [
  {
    id: "1_credit",
    name: "1 Tournament Credit",
    price_inr: 200,
    tournament_credits: 1,
    max_teams_per_tournament: 64,
    badge_text: "Single Event Pass",
    features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
    is_active: true,
    sort_order: 1,
  },
  {
    id: "3_credits",
    name: "3 Tournament Credits",
    price_inr: 600,
    tournament_credits: 3,
    max_teams_per_tournament: 100,
    badge_text: "Weekend Cup Series",
    features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
    is_active: true,
    sort_order: 2,
  },
  {
    id: "5_credits",
    name: "5 Tournament Credits",
    price_inr: 750,
    tournament_credits: 5,
    max_teams_per_tournament: 128,
    badge_text: "Most Popular • Save 25%",
    features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
    is_active: true,
    sort_order: 3,
  },
  {
    id: "10_credits",
    name: "10 Tournament Credits",
    price_inr: 1500,
    tournament_credits: 10,
    max_teams_per_tournament: 256,
    badge_text: "Best Value • Save 25%",
    features: { obs_overlays: true, custom_branding: true, live_streaming: true, ban_system: true },
    is_active: true,
    sort_order: 4,
  },
];

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgBillingPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();

  const [walletRes, plansRes, transactionsRes, upiContentRes] = await Promise.all([
    supabase
      .from("org_wallets")
      .select("*")
      .eq("org_id", adminCtx.org.id)
      .maybeSingle(),
    supabase
      .from("prepaid_plans")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("org_credit_transactions")
      .select("*")
      .eq("org_id", adminCtx.org.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-upi-id")
      .maybeSingle(),
  ]);

  const wallet = (walletRes.data as OrgWallet) || null;
  // Use canonical updated pricing tiers matching the main org landing page
  const dbPlans = (plansRes.data as PrepaidPlan[]) || [];
  const plans = dbPlans.length >= 4 && dbPlans.some(p => p.id === "5_credits") ? dbPlans : CANONICAL_PREPAID_PLANS;
  const transactions = (transactionsRes.data as OrgCreditTransaction[]) || [];
  const platformUpiId = upiContentRes?.data?.content || "princemerja@yesfam";

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto font-sans space-y-8">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <CreditCard className="h-8 w-8 text-brand" />
          <h1 className="text-3xl font-bold uppercase tracking-widest text-white">
            Billing & Tournament Credits
          </h1>
        </div>
        <p className="text-zinc-400 font-sans text-sm">
          Manage your organization's prepaid tournament passes, credit balance, GST profile, and tax invoices.
        </p>
      </div>

      <OrgBillingClient
        orgSlug={orgSlug}
        wallet={wallet}
        plans={plans}
        transactions={transactions}
        platformUpiId={platformUpiId}
        org={adminCtx.org}
      />
    </div>
  );
}
