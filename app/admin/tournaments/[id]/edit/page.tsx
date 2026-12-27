import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { EditTournamentForm } from "./edit-tournament-form";

export const dynamic = "force-dynamic";

export default async function EditTournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  const supabase = await createClient();

  const { data: tournament, error } = await supabase
    .from("tournaments")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !tournament || !isSpouralTournament(tournament)) return notFound();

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
    <div className="p-6 md:p-10 w-full">
      <div className="mb-8">
        <Link href={`/admin/tournaments/${tournament.id}`} className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Edit Tournament</h1>
        <p className="text-zinc-400 font-sans mt-2">Update settings for {tournament.name}.</p>
      </div>

      <EditTournamentForm 
        tournament={tournament} 
        liveStreamUrl={liveStreamUrl} 
        isLiveStreamActive={isLiveStreamActive} 
      />
    </div>
  );
}
