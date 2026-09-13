import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Calendar, Map, Clock } from "lucide-react";
import { formatDateTime } from "@/lib/utils";
import { isAdminTournamentAccessAllowed } from "@/lib/admin-tournament-guard";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    return { title: "Matches Not Found | SkullBreaker Esports" };
  }

  const supabase = await createClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, game, banner_url")
    .eq("slug", slug)
    .single();
  
  if (!tournament) return { title: "Matches Not Found | SkullBreaker Esports" };
  
  const title = `${tournament.name} (${tournament.game}) Matches & Schedules | SkullBreaker Esports`;
  const description = `View custom room schedules, match map rotations, status updates, and schedules for ${tournament.name} on SkullBreaker Esports.`;
  let banner = tournament.banner_url || "https://www.skullbreaker.in/SkullBreaker.webp";
  if (banner && !banner.startsWith("http://") && !banner.startsWith("https://")) {
    banner = `https://www.skullbreaker.in${banner.startsWith("/") ? "" : "/"}${banner}`;
  }
  
  const keywords = [
    // Matches variations
    `${tournament.name} matches`,
    `${tournament.name} schedule`,
    `${tournament.name} fixtures`,
    `${tournament.name} room id`,
    `${tournament.name} room password`,
    `${tournament.name} map rotation`,
    `${tournament.name} timings`,
    `${tournament.name} custom rooms`,
    
    // Game and general
    tournament.game,
    `${tournament.game} matches`,
    `${tournament.game} scrims schedule`,
    `${tournament.game} custom match room`,
    "esports match timings",
    "live custom matches",
    "SkullBreaker custom rooms",
    "SkullBreaker",
    "Skullbreaker Esports",
    `SkullBreaker ${tournament.name} matches`
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `https://www.skullbreaker.in/tournaments/${slug}/matches`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.skullbreaker.in/tournaments/${slug}/matches`,
      siteName: "SkullBreaker Esports",
      images: [
        {
          url: banner,
          secureUrl: banner,
          width: 1200,
          height: 675,
          alt: `${tournament.name} Matches Poster`,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [banner],
    },
  };
}

export const dynamic = "force-dynamic";

export default async function TournamentMatchesPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    notFound();
  }

  const supabase = await createClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, is_multiple_days")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    notFound();
  }

  const { data: matches } = await supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, status, scheduled_time, match_day")
    .eq("tournament_id", tournament.id)
    .order("match_day", { ascending: true })
    .order("scheduled_time", { ascending: true });

  // Sort helper by time (ascending, nulls last)
  const sortMatchesByTime = (a: any, b: any) => {
    if (!a.scheduled_time && !b.scheduled_time) return 0;
    if (!a.scheduled_time) return 1;
    if (!b.scheduled_time) return -1;
    return new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime();
  };

  // Group matches by day if multiple day
  const groupedMatches: Record<number, typeof matches> = {};
  if (tournament.is_multiple_days && matches) {
    matches.forEach((match) => {
      const day = match.match_day || 1;
      if (!groupedMatches[day]) {
        groupedMatches[day] = [];
      }
      groupedMatches[day].push(match);
    });
    // Sort each day's matches by time
    Object.keys(groupedMatches).forEach((dayKey) => {
      const dayMatches = groupedMatches[Number(dayKey)];
      if (dayMatches) {
        dayMatches.sort(sortMatchesByTime);
      }
    });
  }

  // Sort single-day matches by time
  const sortedMatches = matches ? [...matches].sort(sortMatchesByTime) : [];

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
        ) : tournament.is_multiple_days ? (
          <div className="space-y-12 animate-fade-in">
            {Object.keys(groupedMatches)
              .map(Number)
              .sort((a, b) => a - b)
              .map((dayNum) => {
                const dayMatches = groupedMatches[dayNum] || [];
                return (
                  <div key={dayNum} className="space-y-6">
                    <div className="flex items-center gap-4">
                      <h2 className="text-2xl font-bold uppercase tracking-widest text-brand font-mono">
                        Day {dayNum}
                      </h2>
                      <div className="h-px bg-zinc-850 flex-1" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {dayMatches.map((match) => {
                        let bgStyle = {};
                        const lowerMap = match.map_name.toLowerCase();
                        if (tournament.game === 'BGMI') {
                          if (lowerMap === 'erangel' || lowerMap === 'erangle') {
                            bgStyle = { backgroundImage: 'url(/logos/map/erangel.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'miramar') {
                            bgStyle = { backgroundImage: 'url(/logos/map/miramar.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'rondo') {
                            bgStyle = { backgroundImage: 'url(/logos/map/rondo.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          }
                        } else if (tournament.game === 'Free Fire') {
                          if (lowerMap === 'bermuda') {
                            bgStyle = { backgroundImage: 'url(/logos/map/bermuda.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'purgatory') {
                            bgStyle = { backgroundImage: 'url(/logos/map/purgatory.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'kalahari') {
                            bgStyle = { backgroundImage: 'url(/logos/map/kalahari.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'alpine') {
                            bgStyle = { backgroundImage: 'url(/logos/map/Alpine.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'nexterra') {
                            bgStyle = { backgroundImage: 'url(/logos/map/Nextera.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          } else if (lowerMap === 'solara') {
                            bgStyle = { backgroundImage: 'url(/logos/map/solara.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                          }
                        }
                        return (
                          <div key={match.id} className="relative group overflow-hidden border border-zinc-800/80 bg-zinc-950/40 p-6 hover:border-brand/40 transition-all duration-300 flex flex-col bg-cover bg-center" style={bgStyle}>
                            {/* Dark overlay to ensure text contrast */}
                            <div className="absolute inset-0 bg-black/60 group-hover:bg-black/50 transition-colors duration-300" />
                            <div className="relative z-10 flex flex-col h-full">
                              <div className="flex justify-between items-start mb-4">
                                <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest rounded border ${
                                  match.status === 'completed' ? 'bg-zinc-800 text-zinc-400 border-zinc-700' :
                                  match.status === 'active' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30 animate-pulse' :
                                  'bg-brand/10 text-brand border-brand/30'
                                }`}>
                                  {match.status}
                                </span>
                              </div>
                              <h3 className="text-xl font-bold uppercase tracking-wider text-white mb-4">
                                {match.round_name}
                              </h3>
                              <div className="space-y-3 mt-auto pt-4 border-t border-zinc-800/50">
                                <div className="flex items-center gap-3 text-sm font-sans text-zinc-400">
                                  <Map className="h-4 w-4 text-brand" />
                                  <span className="uppercase tracking-widest font-bold text-xs">{match.map_name}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedMatches.map((match) => {
              let bgStyle = {};
              const lowerMap = match.map_name.toLowerCase();
              if (tournament.game === 'BGMI') {
                if (lowerMap === 'erangel' || lowerMap === 'erangle') {
                  bgStyle = { backgroundImage: 'url(/logos/map/erangel.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'miramar') {
                  bgStyle = { backgroundImage: 'url(/logos/map/miramar.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'rondo') {
                  bgStyle = { backgroundImage: 'url(/logos/map/rondo.jpg)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                }
              } else if (tournament.game === 'Free Fire') {
                if (lowerMap === 'bermuda') {
                  bgStyle = { backgroundImage: 'url(/logos/map/bermuda.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'purgatory') {
                  bgStyle = { backgroundImage: 'url(/logos/map/purgatory.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'kalahari') {
                  bgStyle = { backgroundImage: 'url(/logos/map/kalahari.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'alpine') {
                  bgStyle = { backgroundImage: 'url(/logos/map/Alpine.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'nexterra') {
                  bgStyle = { backgroundImage: 'url(/logos/map/Nextera.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                } else if (lowerMap === 'solara') {
                  bgStyle = { backgroundImage: 'url(/logos/map/solara.webp)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' };
                }
              }
              
              return (
                <div key={match.id} className="relative group overflow-hidden border border-zinc-800/80 bg-zinc-950/40 p-6 hover:border-brand/40 transition-all duration-300 flex flex-col bg-cover bg-center" style={bgStyle}>
                  {/* Dark overlay to ensure text contrast */}
                  <div className="absolute inset-0 bg-black/60 group-hover:bg-black/50 transition-colors duration-300" />
                
                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest rounded border ${
                      match.status === 'completed' ? 'bg-zinc-800 text-zinc-400 border-zinc-700' :
                      match.status === 'active' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30 animate-pulse' :
                      'bg-brand/10 text-brand border-brand/30'
                    }`}>
                      {match.status}
                    </span>

                  </div>

                  <h3 className="text-xl font-bold uppercase tracking-wider text-white mb-4">
                    {match.round_name}
                  </h3>

                  <div className="space-y-3 mt-auto pt-4 border-t border-zinc-800/50">
                    <div className="flex items-center gap-3 text-sm font-sans text-zinc-400">
                      <Map className="h-4 w-4 text-brand" />
                      <span className="uppercase tracking-widest font-bold text-xs">{match.map_name}</span>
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
