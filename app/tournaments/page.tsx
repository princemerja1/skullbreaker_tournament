import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Calendar, Users, Trophy, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCachedTournaments } from "@/lib/cached-queries";
import { isCurrentUserAdmin } from "@/lib/admin-tournament-guard";

export const metadata: Metadata = {
  title: "Esports Tournaments & Registrations | SkullBreaker Esports",
  description:
    "Register for upcoming high-stakes gaming tournaments, view live match brackets, schedules, and check team leaderboards organized by SkullBreaker (SB).",
  alternates: {
    canonical: "/tournaments",
  },
};

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  const [allTournaments, isAdmin] = await Promise.all([
    getCachedTournaments(),
    isCurrentUserAdmin()
  ]);

  // Hide tournaments with slugs ending in "-admin" from non-admin users
  const tournaments = isAdmin
    ? allTournaments
    : allTournaments.filter(t => !t.slug?.endsWith("-admin"));

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-16 animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            <span className="text-brand">Tournaments</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl text-lg">
            Compete in our premium esports tournaments. Find active registrations, past events, and live leaderboards.
          </p>
        </div>

        {!tournaments || tournaments.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900/50 border border-zinc-800 rounded-2xl animate-fade-in-up">
            <Trophy className="h-16 w-16 text-zinc-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold uppercase text-white mb-2">No Active Tournaments</h2>
            <p className="text-zinc-500 font-sans">Check back soon for upcoming events.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.map((tournament, idx) => (
              <Link key={tournament.id} href={`/tournaments/${tournament.slug}`}>
                <div 
                  className="glass-card group h-full flex flex-col animate-fade-in-up"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <div className="aspect-video relative overflow-hidden bg-zinc-900 border-b border-zinc-800">
                    {tournament.banner_url ? (
                      <Image 
                        src={tournament.banner_url}
                        alt={tournament.name}
                        fill
                        loading="lazy"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                        <Trophy className="h-12 w-12 text-zinc-700" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                    
                    <div className="absolute top-4 left-4">
                      <span className={`inline-flex px-3 py-1 text-xs font-bold uppercase tracking-widest ${
                        tournament.status === 'registration' ? 'bg-brand text-white' : 
                        tournament.status === 'ongoing' ? 'bg-yellow-500 text-black' :
                        'bg-zinc-800 text-zinc-300 border border-zinc-700'
                      }`}>
                        {tournament.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-brand text-xs font-bold tracking-widest uppercase bg-brand/10 px-2 py-0.5 border border-brand/20 flex items-center gap-1.5">
                        {tournament.game === "BGMI" && <img src="/logos/bgmi.png" alt="BGMI" className="h-3.5 object-contain" />}
                        {tournament.game === "Valorant" && <img src="/logos/valorant.png" alt="Valorant" className="h-3.5 object-contain" />}
                        {tournament.game}
                      </span>
                      <span className="text-zinc-500 text-xs font-bold tracking-widest font-sans uppercase">
                        {tournament.format} format
                      </span>
                    </div>
                    
                    <h3 className="text-2xl font-bold uppercase text-white mb-4 group-hover:text-brand transition-colors">
                      {tournament.name}
                    </h3>
                    
                    <div className="grid grid-cols-2 gap-4 mb-6 flex-1">
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Prize Pool</p>
                        <p className="text-white font-sans text-sm">{tournament.prize_pool || 'TBA'}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Entry Fee</p>
                        <p className="text-white font-sans text-sm">
                          {tournament.entry_fee > 0 ? formatCurrency(tournament.entry_fee) : 'FREE'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Slots</p>
                        <p className="text-white font-sans text-sm flex items-center gap-1">
                          <Users className="h-3 w-3" /> {tournament.max_teams}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Start Date</p>
                        <p className="text-white font-sans text-sm flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500 flex-shrink-0" />
                          <span>
                            {tournament.start_date ? formatDateTime(tournament.start_date) : 'TBA'}
                          </span>
                        </p>
                      </div>
                    </div>
                    
                    <Button className="w-full bg-zinc-900 text-white hover:bg-brand hover:text-white border border-zinc-800 transition-all font-bold uppercase tracking-wider group-hover:border-brand">
                      View Details <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
