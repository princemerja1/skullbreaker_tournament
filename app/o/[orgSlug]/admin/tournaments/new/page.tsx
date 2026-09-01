import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { ArrowLeft, Trophy } from "lucide-react";
import Link from "next/link";
import { CreateOrgTournamentForm } from "./create-org-tournament-form";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function CreateOrgTournamentPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();
  const { data: wallet } = await supabase
    .from("org_wallets")
    .select("tournament_credits")
    .eq("org_id", adminCtx.org.id)
    .maybeSingle();

  const availableCredits = wallet?.tournament_credits ?? 0;

  return (
    <div className="p-6 md:p-10 w-full font-sans max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          href={`/o/${orgSlug}/admin/tournaments`}
          className="inline-flex items-center text-xs text-zinc-500 hover:text-white transition-colors mb-4 font-mono"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournaments
        </Link>
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Trophy className="h-8 w-8 text-brand" /> Create Tournament
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Launch a new official tournament for <span className="font-bold text-white">{adminCtx.org.name}</span>.
        </p>
      </div>

      <CreateOrgTournamentForm orgSlug={orgSlug} availableCredits={availableCredits} />
    </div>
  );
}
