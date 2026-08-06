import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { EditOrgTournamentForm } from "./edit-org-tournament-form";

export const dynamic = "force-dynamic";

export default async function EditOrgTournamentPage({ params }: { params: Promise<{ orgSlug: string; id: string }> }) {
  const { orgSlug, id } = await params;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();

  const { data: tournament, error } = await supabase
    .from("tournaments")
    .select("*")
    .eq("id", id)
    .eq("org_id", adminCtx.org.id)
    .single();

  if (error || !tournament) return notFound();

  const { data: liveStreamContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", `tournament-${id}-live-stream`)
    .single();

  const { data: liveStreamActiveContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", `tournament-${id}-live-stream-active`)
    .single();

  const liveStreamUrl = liveStreamContent?.content || "";
  const isLiveStreamActive = liveStreamActiveContent?.content === "true";

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto font-sans">
      <div className="mb-8">
        <Link 
          href={`/o/${orgSlug}/admin/tournaments/${tournament.id}`} 
          className="inline-flex items-center text-xs text-zinc-500 hover:text-white transition-colors mb-4 font-mono uppercase tracking-widest"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournament
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Edit Tournament</h1>
        <p className="text-zinc-400 font-sans mt-2 text-sm">Update settings and rules for {tournament.name}.</p>
      </div>

      <EditOrgTournamentForm 
        orgSlug={orgSlug}
        tournament={tournament} 
        liveStreamUrl={liveStreamUrl} 
        isLiveStreamActive={isLiveStreamActive} 
      />
    </div>
  );
}
