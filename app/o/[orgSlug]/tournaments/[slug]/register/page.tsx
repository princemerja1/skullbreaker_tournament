import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOrgBranding } from "@/lib/org-context";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { RegistrationForm } from "@/components/register/registration-form";
import { ArrowLeft, Trophy } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const serviceClient = createServiceClient();
  const { data: tournament } = await serviceClient
    .from("tournaments")
    .select("name")
    .eq("slug", slug)
    .single();

  const title = tournament 
    ? `${tournament.name} - ${branding.orgName} | CHARUSAT SPOURAL`
    : `${branding.orgName} - CHARUSAT SPOURAL`;

  return {
    title: `Register: ${title}`,
    description: `Register for ${tournament?.name || 'Tournament'} organized by ${branding.orgName} on CHARUSAT SPOURAL.`,
  };
}

export default async function OrgRegisterPage({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?redirectTo=/o/${orgSlug}/tournaments/${slug}/register`);
  }

  const adminCtx = await getOrgAdminContext(orgSlug);
  const isAdmin = adminCtx.allowed;

  const serviceClient = createServiceClient();
  const { data: tournament } = await serviceClient
    .from("tournaments")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!tournament) {
    notFound();
  }

  const { count: verifiedCount } = await serviceClient
    .from("tournament_teams")
    .select("*", { count: "exact", head: true })
    .eq("tournament_id", tournament.id)
    .eq("payment_status", "verified");

  const isUnlimited = tournament.registration_type === "unlimited" || tournament.max_teams === null || (tournament.max_teams ?? 0) <= 0;
  const slotsAvailable = isUnlimited || (verifiedCount || 0) < tournament.max_teams;

  return (
    <div className="min-h-screen pt-8 pb-24 px-4 max-w-4xl mx-auto font-sans">
      <Link href={`/o/${orgSlug}/tournaments/${slug}`} className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-mono mb-6 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to Tournament
      </Link>

      <div className="mb-8 text-center">
        <div 
          className="h-16 w-16 rounded-xl bg-zinc-900 mx-auto mb-4 flex items-center justify-center font-bold text-xl overflow-hidden shadow-xl border border-zinc-800"
        >
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.orgName} className="h-full w-full object-cover" />
          ) : (
            <span style={{ color: branding.primaryColor }}>{branding.orgName.slice(0, 2).toUpperCase()}</span>
          )}
        </div>
        <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-wider text-white mb-1">
          {tournament.name}
        </h1>
        <p className="text-zinc-400 font-mono text-xs">
          {tournament.name} - {branding.orgName} | CHARUSAT SPOURAL
        </p>
      </div>

      <RegistrationForm
        tournamentId={tournament.id}
        entryFee={tournament.entry_fee}
        tournamentName={tournament.name}
        slotsAvailable={slotsAvailable}
        userId={user.id}
        userEmail={user.email}
        isAdmin={isAdmin}
        customUpiId={branding.paymentUpiId}
        customOrgName={branding.orgName}
        customOrgSlug={orgSlug}
      />
    </div>
  );
}
