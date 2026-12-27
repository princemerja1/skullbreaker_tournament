import { createClient } from "@/lib/supabase/server";
import { Gamepad2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { isSpouralTournament } from "@/lib/tournament-scope";

export const dynamic = "force-dynamic";

export default async function AdminMatchesPage() {
  const supabase = await createClient();

  const { data: rawMatches } = await supabase
    .from("tournament_matches")
    .select(`
      id, 
      round_name, 
      map_name, 
      status, 
      room_id, 
      room_pass,
      match_day,
      scheduled_time,
      tournaments ( name, slug, is_multiple_days, point_system )
    `)
    .in("status", ["pending", "active"])
    .order("scheduled_time", { ascending: true });

  const matches = (rawMatches || []).filter((m: any) => isSpouralTournament(m.tournaments));

  // Sort matches by time (nulls last)
  const sortedMatches = matches ? [...matches].sort((a: any, b: any) => {
    if (!a.scheduled_time && !b.scheduled_time) return 0;
    if (!a.scheduled_time) return 1;
    if (!b.scheduled_time) return -1;
    return new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime();
  }) : [];

  return (
    <div className="p-6 md:p-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Match Operations</h1>
          <p className="text-zinc-400 font-sans mt-2 text-sm">Manage live matches, distribute rooms, and enter results.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {sortedMatches && sortedMatches.length > 0 ? (
          sortedMatches.map((match: any) => (
            <div key={match.id} className="glass-card p-6 border border-zinc-800">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs text-brand font-bold uppercase tracking-widest mb-1">
                    {match.tournaments?.name || "Unknown Tournament"}
                    {match.tournaments?.is_multiple_days && (
                      <span className="ml-2 text-[10px] bg-brand/10 border border-brand/20 px-1.5 py-0.5 rounded font-mono">Day {match.match_day}</span>
                    )}
                  </p>
                  <h3 className="text-xl font-bold text-white uppercase tracking-wider">{match.round_name} • {match.map_name}</h3>
                </div>
                <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${
                  match.status === 'active' ? 'bg-green-500/10 text-green-500 border-green-500/20 animate-pulse' : 
                  'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                }`}>
                  {match.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-zinc-950 p-3 border border-zinc-800 font-mono">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Room ID</p>
                  <p className="text-white text-sm">{match.room_id || "Not generated"}</p>
                </div>
                <div className="bg-zinc-950 p-3 border border-zinc-800 font-mono">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Password</p>
                  <p className="text-white text-sm">{match.room_pass || "Not generated"}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <Link href={`/admin/matches/${match.id}/room`} className="flex-1">
                  <Button variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 font-bold uppercase text-xs tracking-wider">
                    Update Room
                  </Button>
                </Link>
                <Link href={`/admin/matches/${match.id}/score`} className="flex-1">
                  <Button className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase text-xs tracking-wider">
                    Enter Scores
                  </Button>
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full glass-card py-24 text-center border border-zinc-800">
            <Gamepad2 className="h-16 w-16 text-zinc-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold uppercase text-white mb-2 tracking-widest">No Active Matches</h2>
            <p className="text-zinc-500 font-sans text-sm">There are no pending or active matches at this time.</p>
          </div>
        )}
      </div>
      
      <div className="mt-12 bg-blue-900/10 border border-blue-900/30 p-6 rounded-xl flex items-start gap-4 text-blue-400">
        <AlertCircle className="h-6 w-6 shrink-0" />
        <div>
          <h4 className="font-bold uppercase tracking-widest mb-1">Notice</h4>
          <p className="text-sm font-sans">
            Score entry is manual. Match results uploaded via CSV or manual entry will automatically update the public leaderboards.
          </p>
        </div>
      </div>
    </div>
  );
}
