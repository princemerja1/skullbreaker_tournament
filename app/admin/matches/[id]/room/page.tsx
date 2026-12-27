import { updateMatchRoom } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { isSpouralTournament } from "@/lib/tournament-scope";

export const dynamic = "force-dynamic";

export default async function MatchRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const supabase = createServiceClient();
  const { data: match } = await supabase
    .from("tournament_matches")
    .select("*, tournaments(name, id, slug, point_system)")
    .eq("id", resolvedParams.id)
    .single();

  if (!match || !isSpouralTournament((match as any).tournaments)) return notFound();

  return (
    <div className="p-6 md:p-10 w-full">
      <div className="mb-8">
        <Link href={`/admin/tournaments/${match.tournament_id}?tab=matches`} className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Matches
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Update Room Details</h1>
        <p className="text-zinc-400 font-sans mt-2">{match.tournaments?.name} • {match.round_name}</p>
      </div>

      <form action={updateMatchRoom} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
        <input type="hidden" name="match_id" value={match.id} />
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Room ID</label>
            <Input name="room_id" placeholder="e.g. 5123456" defaultValue={match.room_id || ""} required />
          </div>
          
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Password</label>
            <Input name="room_pass" placeholder="e.g. spoural2026" defaultValue={match.room_pass || ""} required />
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Save className="h-4 w-4 mr-2" /> Broadcast Details
          </Button>
        </div>
      </form>
    </div>
  );
}
