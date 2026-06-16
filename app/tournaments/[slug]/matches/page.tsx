import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Calendar, Map, Clock } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TournamentMatchesPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  const supabase = await createClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    notFound();
  }

  const { data: matches } = await supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, status, scheduled_time, room_id")
    .eq("tournament_id", tournament.id)
    .order("scheduled_time", { ascending: true });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 pt-24 relative overflow-hidden min-h-screen">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="mb-6 relative z-10 animate-fade-in-up">
        <Link href={`/tournaments/${slug}`} className="inline-flex items-center text-zinc-400 hover:text-brand transition-colors text-sm font-bold uppercase tracking-wider font-sans">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to {tournament.name}
        </Link>
      </div>

      <div className="mb-10 text-center relative z-10 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none">
          Match <span className="text-brand">Schedule</span>
        </h1>
        <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-sm font-sans">
          Official match timings and status for {tournament.name}.
        </p>
      </div>

      <div className="relative z-10 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
        {(!matches || matches.length === 0) ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
            <Calendar className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
              No Matches Scheduled
            </h3>
            <p className="text-sm font-sans text-zinc-500 mt-2">
              The organizers haven't generated the match schedule yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matches.map((match) => {
              let bgStyle = {};
              if (tournament.game === 'BGMI') {
                const lowerMap = match.map_name.toLowerCase();
                if (lowerMap === 'erangel' || lowerMap === 'erangle') {
                  bgStyle = { backgroundImage: 'url(/logos/erangel.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'miramar') {
                  bgStyle = { backgroundImage: 'url(/logos/miramar.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'rondo') {
                  bgStyle = { backgroundImage: 'url(/logos/rondo.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                }
              }
              
              return (
                <div key={match.id} className="glass-card p-6 border border-zinc-800 hover:border-brand/50 transition-colors flex flex-col bg-cover bg-center relative overflow-hidden" style={bgStyle}>
                  {Object.keys(bgStyle).length > 0 && <div className="absolute inset-0 bg-black/70" />}
                
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest rounded border ${
                      match.status === 'completed' ? 'bg-zinc-800 text-zinc-400 border-zinc-700' :
                      match.status === 'active' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30 animate-pulse' :
                      'bg-brand/10 text-brand border-brand/30'
                    }`}>
                      {match.status}
                    </span>
                    {match.room_id && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        ID: {match.room_id}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-bold uppercase tracking-wider text-white mb-4">
                    {match.round_name}
                  </h3>

                  <div className="space-y-3 mt-auto pt-4 border-t border-zinc-800/50">
                    <div className="flex items-center gap-3 text-sm font-sans text-zinc-400">
                      <Map className="h-4 w-4 text-brand" />
                      <span className="uppercase tracking-widest font-bold text-xs">{match.map_name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-sans text-zinc-400">
                      <Clock className="h-4 w-4 text-blue-500" />
                      <span>{match.scheduled_time ? formatDateTime(match.scheduled_time) : 'TBA'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )})}
          </div>
        )}
      </div>
    </div>
  );
}
