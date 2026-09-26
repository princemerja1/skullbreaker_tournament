import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrgBranding } from "@/lib/org-context";
import { createServiceClient } from "@/lib/supabase/server";
import { formatCurrency, formatDateTime, extractWhatsAppLink, getPlacementPoints } from "@/lib/utils";
import { ArrowLeft, Users, Calendar, Trophy, IndianRupee, Map as MapIcon, Crosshair, FileText, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getCachedVerifiedTeams,
  getCachedMatches,
  getCachedContentBySlug,
  getCachedTournamentPlayers,
  getCachedTournamentResults
} from "@/lib/cached-queries";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; slug: string }>;
  searchParams?: Promise<{ from?: string }>;
}

function getYoutubeVideoId(url: string) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, game, description, banner_url, entry_fee, prize_pool")
    .eq("slug", slug)
    .single();

  if (!tournament) return { title: `${branding.orgName} - SkullBreaker` };

  const title = `${tournament.name} - ${branding.orgName} | SkullBreaker`;
  const description = tournament.description || `${tournament.name} organized by ${branding.orgName} on SkullBreaker Esports platform.`;
  let banner = tournament.banner_url || branding.logoUrl || "https://www.skullbreaker.in/SkullBreaker.webp";
  if (banner && !banner.startsWith("http://") && !banner.startsWith("https://")) {
    banner = `https://www.skullbreaker.in${banner.startsWith("/") ? "" : "/"}${banner}`;
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: `${branding.orgName} - SkullBreaker`,
      images: [
        {
          url: banner,
          secureUrl: banner,
          width: 1200,
          height: 675,
          alt: `${tournament.name} Poster`,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [banner],
    }
  };
}

export default async function OrgTournamentDetailPage({ params, searchParams }: Props) {
  const { orgSlug, slug } = await params;
  const sParams = (await searchParams) || {};
  const isFromMain = sParams.from === "main" || sParams.from === "skullbreaker";
  const fromQuery = isFromMain ? "?from=main" : "";
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();
  const authResult = await supabase.auth.getUser();
  const user = authResult.data.user;

  const { data: tournament } = await supabase
    .from("tournaments")
    .select("*")
    .eq("slug", slug)
    .single();

  if (!tournament) {
    notFound();
  }

  // Fetch all tournament data in parallel
  const [
    verifiedTeams,
    matchesData,
    liveStreamContent,
    liveStreamActiveContent,
    userRegistrationData,
    playersData,
    resultsData
  ] = await Promise.all([
    getCachedVerifiedTeams(tournament.id),
    getCachedMatches(tournament.id),
    getCachedContentBySlug(`tournament-${tournament.id}-live-stream`),
    getCachedContentBySlug(`tournament-${tournament.id}-live-stream-active`),
    user
      ? supabase
          .from("tournament_teams")
          .select("payment_status")
          .eq("tournament_id", tournament.id)
          .eq("user_id", user.id)
          .not("payment_status", "eq", "rejected")
          .maybeSingle()
      : Promise.resolve({ data: null }),
    tournament.status === "completed"
      ? getCachedTournamentPlayers(tournament.id)
      : Promise.resolve([]),
    tournament.status === "completed"
      ? getCachedTournamentResults(tournament.id)
      : Promise.resolve({ teamResults: [], playerResults: [] })
  ]);
  
  const liveStreamUrl = liveStreamContent?.content || "";
  const isLiveStreamActive = tournament.status === "completed" ? false : (liveStreamActiveContent?.content === "true");
  const liveVideoId = getYoutubeVideoId(liveStreamUrl);

  const mapPool = Array.from(new Set((matchesData || []).map(m => m.map_name).filter(Boolean)));

  const registered = verifiedTeams?.length || 0;
  const isUnlimited = tournament.registration_type === "unlimited" || tournament.max_teams === null || (tournament.max_teams ?? 0) <= 0;
  const slotsLeft = isUnlimited ? "Unlimited" : Math.max(0, (tournament.max_teams || 0) - registered);
  const isOpen = tournament.status === 'registration' && (isUnlimited || registered < (tournament.max_teams || 0));

  const userRegistration = userRegistrationData?.data || null;

  // Calculate Winners & MVP if Completed
  let winners: any[] = [];
  let overallMvp: any = null;
  
  if (tournament.status === 'completed') {
    const results = resultsData.teamResults;
    const playerKillsData = resultsData.playerResults;
    const players = playersData;

    const teamStats = new Map();
    verifiedTeams?.forEach(team => {
      teamStats.set(team.id, { ...team, total_points: 0, total_kills: 0, total_placement_points: 0 });
    });

    results?.forEach(result => {
      const team = teamStats.get(result.team_id);
      if (team) {
        team.total_points += result.points;
        team.total_kills += result.kills;
        team.total_placement_points += getPlacementPoints(result.placement || 0);
      }
    });

    winners = Array.from(teamStats.values())
      .filter(t => t.total_points > 0 || t.total_kills > 0)
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
        return b.total_kills - a.total_kills;
      })
      .slice(0, 4);

    if (players && players.length > 0) {
      const playerStats = new Map();
      players.forEach(player => {
        const team = verifiedTeams?.find(t => t.id === player.tournament_team_id);
        playerStats.set(player.id, {
          ...player,
          team_name: team?.team_name || "Unknown",
          team_logo: team?.logo_url,
          total_kills: 0,
        });
      });

      playerKillsData?.forEach(pk => {
        const player = playerStats.get(pk.player_id);
        if (player) {
          player.total_kills += pk.kills;
        }
      });

      overallMvp = Array.from(playerStats.values())
        .filter(p => p.total_kills > 0)
        .sort((a, b) => b.total_kills - a.total_kills)[0] || null;
    }
  }

  const prizesRaw = tournament.prize_distribution || {};
  const prizes: Record<string, { amount: number; free_slot?: boolean }> = {};
  for (const [rank, val] of Object.entries(prizesRaw)) {
    if (typeof val === "number" || typeof val === "string") {
      prizes[rank] = { amount: Number(val) || 0, free_slot: false };
    } else if (val && typeof val === "object") {
      prizes[rank] = {
        amount: Number((val as any).amount || 0),
        free_slot: !!(val as any).free_slot
      };
    }
  }
  const hasPrizes = Object.keys(prizes).length > 0;

  return (
    <div className="min-h-screen font-sans">
      {/* Hero Header */}
      <div className="relative h-[50vh] min-h-[400px] border-b border-zinc-800">
        {tournament.banner_url ? (
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${tournament.banner_url})` }}
          />
        ) : (
          <div className="absolute inset-0 bg-zinc-900 grid-pattern" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/20" />
        
        <div className="absolute inset-0 max-w-7xl mx-auto px-4 flex flex-col justify-end pb-12 z-10 animate-fade-in-up">
          <Link 
            href={isFromMain ? "/tournaments" : `/o/${orgSlug}/tournaments`} 
            className="inline-flex items-center text-zinc-400 hover:text-white transition-colors mb-6 text-sm font-bold uppercase tracking-wider font-sans"
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> {isFromMain ? "Back to All Tournaments" : `Back to ${branding.orgName} Tournaments`}
          </Link>
          
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className={`px-3 py-1 text-xs font-bold uppercase tracking-widest ${
              tournament.status === 'registration' ? 'bg-brand text-white' : 
              tournament.status === 'ongoing' ? 'bg-yellow-500 text-black' :
              'bg-zinc-800 text-zinc-300 border border-zinc-700'
            }`}>
              {tournament.status}
            </span>
            <span 
              className="px-3 py-1 text-xs font-bold uppercase tracking-widest flex items-center gap-2 border"
              style={{ backgroundColor: `${branding.primaryColor}20`, borderColor: `${branding.primaryColor}40`, color: branding.primaryColor }}
            >
              {tournament.game === "BGMI" && <img src="/logos/bgmi.png" alt="BGMI" className="h-4 object-contain" />}
              {tournament.game === "Valorant" && <img src="/logos/valorant.png" alt="Valorant" className="h-4 object-contain" />}
              {tournament.game}
            </span>
            <span className="bg-zinc-900 text-zinc-300 border border-zinc-700 px-3 py-1 text-xs font-bold uppercase tracking-widest">
              {tournament.format}
            </span>
          </div>
          
          <div className="flex items-center gap-4 mb-4">
            {branding.logoUrl && (
              <img 
                src={branding.logoUrl} 
                alt={branding.orgName} 
                className="h-16 w-16 object-contain drop-shadow-xl" 
              />
            )}
            <div>
              <h1 className="text-4xl md:text-6xl font-bold uppercase tracking-wider text-white">
                {tournament.name}
              </h1>
              <p className="text-xs font-mono text-zinc-400 mt-1">
                {tournament.name} - {branding.orgName} | SkullBreaker
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4 md:gap-8 text-sm font-sans text-zinc-300">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-green-500" /> 
              <span className="font-bold text-white">Entry:</span> {tournament.entry_fee > 0 ? formatCurrency(tournament.entry_fee) : 'FREE'}
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" /> 
              <span className="font-bold text-white">Prize:</span> {tournament.prize_pool || 'TBA'}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-500" /> 
              <span className="font-bold text-white">Starts:</span> {tournament.start_date ? formatDateTime(tournament.start_date) : 'TBA'}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex flex-col lg:grid lg:grid-cols-3 gap-8">
          
          {/* Main Content */}
          <div className="order-2 lg:order-1 lg:col-span-2 space-y-12">
            
            {/* Winners & MVP Showcase */}
            {tournament.status === 'completed' && (winners.length > 0 || overallMvp) && (
              <section className="animate-fade-in-up">
                <div className="space-y-6">
                  {winners.length > 0 && (
                    <div className="bg-gradient-to-br from-yellow-500/20 via-zinc-900 to-zinc-950 p-8 rounded-xl border border-yellow-500/30 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-8 opacity-10">
                        <Trophy className="w-32 h-32 text-yellow-500" />
                      </div>
                      <h2 className="text-3xl font-bold uppercase text-white mb-8 flex items-center gap-3">
                        <Trophy className="h-8 w-8 text-yellow-500" /> Champions
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 relative z-10">
                        {winners.map((winner, idx) => (
                          <div key={winner.id} className={`glass-card p-6 flex flex-col items-center text-center border ${
                            idx === 0 ? 'border-yellow-500/50 bg-yellow-500/10 scale-105 animate-pulse-subtle' : 
                            idx === 1 ? 'border-zinc-400/50 bg-zinc-400/10' : 
                            idx === 2 ? 'border-amber-700/50 bg-amber-700/10' : 
                            'border-zinc-700/50 bg-zinc-800/10'
                          }`}>
                            <div className="mb-4 relative">
                              {winner.logo_url ? (
                                <img src={winner.logo_url} alt={winner.team_name} className="w-20 h-20 rounded-full object-cover border-2 border-zinc-700" />
                              ) : (
                                <div className="w-20 h-20 rounded-full bg-zinc-800 border-2 border-zinc-700 flex items-center justify-center text-xl font-bold text-zinc-400">
                                  {winner.team_name.substring(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-black text-sm border-2 border-zinc-900 ${
                                idx === 0 ? 'bg-yellow-500' : 
                                idx === 1 ? 'bg-zinc-300' : 
                                idx === 2 ? 'bg-amber-600' : 
                                'bg-zinc-600 text-zinc-100'
                              }`}>
                                #{idx + 1}
                              </div>
                            </div>
                            <h3 className="font-bold uppercase text-white text-lg truncate w-full">{winner.team_name}</h3>
                            <p className="text-xs font-mono text-zinc-400 mt-1">{winner.total_points} Pts</p>
                            {prizes[idx + 1] && (
                              <div className="mt-3 flex flex-col gap-1.5 items-center w-full">
                                {prizes[idx + 1].amount > 0 && (
                                  <div className="text-brand font-bold bg-brand/10 px-3 py-1 rounded text-sm flex items-center gap-1">
                                    <IndianRupee className="h-3 w-3" /> {prizes[idx + 1].amount}
                                  </div>
                                )}
                                {prizes[idx + 1].free_slot && (
                                  <div className="text-yellow-500 font-bold bg-yellow-500/10 px-3 py-1 rounded text-[10px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1 border border-yellow-500/20 text-center w-full max-w-[180px]">
                                    {idx === 3 ? "+ Free Slot in Upcoming Tournament" : "+ Free Slot"}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MVP Showcase Card */}
                  {overallMvp && (
                    <div className="bg-gradient-to-br from-brand/20 via-zinc-900 to-zinc-950 p-8 rounded-xl border border-brand/30 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-8 opacity-10">
                        <Crosshair className="w-32 h-32 text-brand" />
                      </div>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="flex items-center gap-6">
                          <div className="relative shrink-0">
                            {overallMvp.team_logo ? (
                              <img src={overallMvp.team_logo} alt={overallMvp.team_name} className="w-20 h-20 rounded-full object-cover border-2 border-brand" />
                            ) : (
                              <div className="w-20 h-20 rounded-full bg-zinc-900 border-2 border-brand flex items-center justify-center text-brand text-2xl font-bold">
                                MVP
                              </div>
                            )}
                            <div className="absolute -bottom-2 -right-2 bg-brand text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border-2 border-zinc-950">
                              MVP
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono font-bold text-brand uppercase tracking-widest block mb-1">Tournament Most Valuable Player</span>
                            <h3 className="text-3xl font-extrabold uppercase text-white tracking-wide">{overallMvp.player_name}</h3>
                            <span className="text-sm font-sans text-zinc-400">{overallMvp.team_name}</span>
                          </div>
                        </div>

                        <div className="bg-zinc-950/80 border border-zinc-800 rounded-lg px-6 py-4 flex flex-col justify-center items-center shrink-0 min-w-[150px] shadow-lg">
                          <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest mb-1.5">Total Kills</span>
                          <span className="text-4xl font-extrabold text-brand font-orbitron">{overallMvp.total_kills}</span>
                          <span className="text-[10px] font-sans text-zinc-400 mt-1 uppercase tracking-wider">Eliminations</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Prize Distribution */}
            {hasPrizes && (
              <section className="animate-fade-in-up">
                <h2 className="text-3xl font-bold uppercase text-white mb-6 flex items-center gap-3">
                  <IndianRupee className="h-6 w-6 text-brand" /> Prize Pool
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {Object.entries(prizes)
                    .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
                    .map(([rank, item]) => (
                    <div key={rank} className="glass-card p-5 text-center border-l-4 border-l-brand bg-gradient-to-r from-brand/5 to-transparent flex flex-col justify-center items-center">
                      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-1">Rank {rank}</p>
                      {item.amount > 0 && (
                        <p className="text-2xl font-bold text-white flex items-center justify-center gap-1">
                          <IndianRupee className="h-5 w-5 text-brand" /> {item.amount}
                        </p>
                      )}
                      {item.free_slot && (
                        <p className="text-xs font-bold text-yellow-500 uppercase tracking-widest mt-2 border border-yellow-500/20 bg-yellow-500/5 px-2 py-0.5 rounded">
                          + Free Slot in Upcoming Tournament
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Rules & Description */}
            <section className="animate-fade-in-up">
              <h2 className="text-3xl font-bold uppercase text-white mb-6 flex items-center gap-3">
                <FileText className="h-6 w-6 text-brand" /> About & Rules
              </h2>
              <div className="glass-card p-6 md:p-8 text-zinc-300 font-sans prose prose-invert prose-brand max-w-none whitespace-pre-line">
                {tournament.description ? (
                  tournament.description
                ) : (
                  <p>Rules and detailed information will be updated soon by {branding.orgName}.</p>
                )}
              </div>
            </section>
            
            {/* Map Pool */}
            {mapPool.length > 0 && (
              <section className="animate-fade-in-up">
                <h2 className="text-3xl font-bold uppercase text-white mb-6 flex items-center gap-3">
                  <MapIcon className="h-6 w-6 text-brand" /> Map Pool
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {mapPool.map((mapName) => {
                    let bgStyle = {};
                    const lowerMap = mapName.toLowerCase();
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
                      <div 
                        key={mapName} 
                        className="relative group overflow-hidden border border-zinc-800/80 bg-zinc-950/40 p-6 text-center hover:border-brand/40 transition-all duration-300 h-28 flex flex-col justify-center items-center bg-cover bg-center"
                        style={bgStyle}
                      >
                        <div className="absolute inset-0 bg-black/60 group-hover:bg-black/50 transition-colors duration-300" />
                        
                        <div className="relative z-10 flex flex-col items-center">
                          <h3 className="text-xl font-bold uppercase text-white tracking-wider mb-1.5 group-hover:scale-105 transition-transform duration-300">
                            {mapName}
                          </h3>
                          <span className="text-[10px] font-sans font-bold text-brand tracking-widest uppercase border border-brand/20 bg-brand/5 px-2.5 py-0.5 rounded-full">
                            Scheduled Map
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Registered Teams List */}
            <section className="animate-fade-in-up">
              <h2 className="text-3xl font-bold uppercase text-white mb-6 flex items-center gap-3">
                <Users className="h-6 w-6 text-brand" /> Registered Teams ({registered})
              </h2>
              {registered > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {verifiedTeams?.map((team) => (
                    <div key={team.id} className={`glass-card p-4 flex items-center gap-3 border transition-colors ${team.is_disqualified ? 'border-red-900/40 bg-red-950/20' : 'border-zinc-800 hover:border-brand/50'}`}>
                      {team.logo_url ? (
                        <img src={team.logo_url} alt={team.team_name} className={`w-10 h-10 rounded-full object-cover border ${team.is_disqualified ? 'border-red-900/60 opacity-60' : 'border-zinc-700'}`} />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-400">
                          {team.team_name.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="flex flex-col min-w-0">
                        <span className={`font-bold uppercase text-sm truncate ${team.is_disqualified ? 'line-through text-zinc-400' : 'text-white'}`}>
                          {team.team_name}
                        </span>
                        {team.is_disqualified ? (
                          <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest" title={team.disqualification_reason || "Disqualified"}>
                            Disqualified
                          </span>
                        ) : team.room_slot ? (
                          <span className="text-[10px] font-bold text-brand uppercase tracking-widest">
                            Slot {team.room_slot}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass-card p-8 text-center border border-zinc-800">
                  <p className="text-zinc-500 font-sans">No teams have verified their registration yet.</p>
                  {isOpen && <p className="text-brand font-bold uppercase tracking-widest text-xs mt-2">Be the first to register!</p>}
                </div>
              )}
            </section>
          </div>

          {/* Sidebar / Registration CTA Actions */}
          <div className="order-1 lg:order-2 space-y-6 animate-fade-in-up">
            <div className="glass-card p-6 border-t-4" style={{ borderTopColor: branding.primaryColor }}>
              <h3 className="text-2xl font-bold uppercase text-white mb-6 text-center">Registration Status</h3>
              
              <div className="flex justify-between items-end mb-2">
                <span className="text-sm font-sans text-zinc-400">Registered Teams</span>
                <span className="text-2xl font-bold text-white">
                  {registered} <span className="text-sm text-zinc-500">/ {isUnlimited ? "∞ (Open)" : tournament.max_teams}</span>
                </span>
              </div>
              
              <div className="w-full bg-zinc-900 rounded-full h-2 mb-6 overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all" 
                  style={{ 
                    width: isUnlimited ? "100%" : `${Math.min(100, (registered / (tournament.max_teams || 1)) * 100)}%`,
                    backgroundColor: branding.primaryColor
                  }}
                />
              </div>

              {userRegistration ? (
                <div className="space-y-4">
                  <p className="text-sm font-bold uppercase tracking-widest text-center mb-2" style={{ color: branding.primaryColor }}>
                    Already Registered
                  </p>
                  <Button disabled className="w-full h-14 bg-zinc-800 font-bold text-lg uppercase tracking-wider rounded-none border border-zinc-700" style={{ color: branding.primaryColor }}>
                    Status: {userRegistration.payment_status}
                  </Button>
                  {userRegistration.payment_status === 'verified' && extractWhatsAppLink(tournament.whatsapp_group_link) && (
                    <div className="mt-4 border border-[#25D366]/30 bg-[#25D366]/10 p-4 rounded-lg">
                      <p className="text-xs text-zinc-300 font-sans text-center mb-3">
                        All tournament related information will be provided in the WhatsApp group.
                      </p>
                      <a href={extractWhatsAppLink(tournament.whatsapp_group_link)!} target="_blank" rel="noopener noreferrer" className="block w-full">
                        <Button className="w-full bg-[#25D366] hover:bg-[#1DA851] text-black font-bold uppercase tracking-wider gap-2">
                          Join WhatsApp Group
                        </Button>
                      </a>
                    </div>
                  )}
                </div>
              ) : isOpen ? (
                <div className="space-y-4">
                  <p className="text-sm text-green-500 font-bold uppercase tracking-widest text-center mb-2">
                    {isUnlimited ? "Open Registration" : `${slotsLeft} Slots Remaining`}
                  </p>
                  <Link href={`/o/${orgSlug}/tournaments/${slug}/register${fromQuery}`} className="block w-full">
                    <Button 
                      className="w-full h-14 text-white font-bold text-lg uppercase tracking-wider rounded-none hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: branding.primaryColor }}
                    >
                      Register Team
                    </Button>
                  </Link>
                </div>
              ) : tournament.status === 'upcoming' ? (
                <div className="space-y-4">
                  <p className="text-sm text-yellow-500 font-bold uppercase tracking-widest text-center mb-2">
                    Opening Soon
                  </p>
                  <Button disabled className="w-full h-14 bg-zinc-800 text-zinc-500 font-bold text-lg uppercase tracking-wider rounded-none">
                    Registration Not Started
                  </Button>
                </div>
              ) : tournament.status === 'registration' && !isUnlimited && registered >= (tournament.max_teams || 0) ? (
                <div className="space-y-4">
                  <p className="text-sm text-red-500 font-bold uppercase tracking-widest text-center mb-2">
                    Registration Full
                  </p>
                  <Button disabled className="w-full h-14 bg-zinc-800 text-zinc-500 font-bold text-lg uppercase tracking-wider rounded-none">
                    All Slots Booked
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-red-500 font-bold uppercase tracking-widest text-center mb-2">
                    Registration Closed
                  </p>
                  <Button disabled className="w-full h-14 bg-zinc-800 text-zinc-500 font-bold text-lg uppercase tracking-wider rounded-none">
                    Tournament {tournament.status}
                  </Button>
                </div>
              )}
            </div>

            {/* Quick Links Card */}
            <div className="glass-card p-6">
              <h3 className="text-xl font-bold uppercase text-white mb-4">Quick Links</h3>
              <div className="space-y-3">
                <Link href={`/o/${orgSlug}/tournaments/${slug}/leaderboard${fromQuery}`} className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 hover:border-brand text-zinc-300 hover:text-white transition-colors group">
                  <span className="font-bold uppercase tracking-wider flex items-center gap-2">
                    <Crosshair className="h-4 w-4" style={{ color: branding.primaryColor }} /> Leaderboard
                  </span>
                  <ArrowLeft className="h-4 w-4 rotate-180 group-hover:text-white transition-colors" />
                </Link>
                <Link href={`/o/${orgSlug}/tournaments/${slug}/matches${fromQuery}`} className="flex items-center justify-between p-3 bg-zinc-900/50 border border-zinc-800 hover:border-brand text-zinc-300 hover:text-white transition-colors group">
                  <span className="font-bold uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="h-4 w-4" style={{ color: branding.primaryColor }} /> Match Schedule
                  </span>
                  <ArrowLeft className="h-4 w-4 rotate-180 group-hover:text-white transition-colors" />
                </Link>
              </div>
            </div>

            {/* Live Stream Section */}
            {liveVideoId && (
              <section className="animate-fade-in-up">
                <div className="bg-gradient-to-br from-[#050505] to-zinc-950 p-6 rounded-xl border border-zinc-800 relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(230,0,40,0.1),transparent)] pointer-events-none"></div>
                  
                  <div className="flex items-center gap-3 mb-6 relative z-10">
                    {isLiveStreamActive ? (
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                      </span>
                    ) : (
                      <span className="relative flex h-3 w-3">
                        <span className={`relative inline-flex rounded-full h-3 w-3 ${tournament.status === "completed" ? "bg-green-500" : "bg-zinc-500"}`}></span>
                      </span>
                    )}
                    <h2 className="text-xl font-bold uppercase text-white tracking-widest flex items-center gap-2">
                      {isLiveStreamActive ? "Live Action" : (tournament.status === "completed" ? "Watch Tournament" : "Upcoming Stream")}
                    </h2>
                  </div>
                  
                  <Link href={liveStreamUrl} target="_blank" className="block aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 shadow-[0_0_50px_-12px_rgba(230,0,40,0.3)] bg-black group relative cursor-pointer z-10">
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                      style={{ backgroundImage: `url('https://img.youtube.com/vi/${liveVideoId}/maxresdefault.jpg')` }}
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
                    
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className={`h-20 w-20 rounded-full ${isLiveStreamActive ? 'bg-red-600/90 shadow-[0_0_30px_rgba(230,0,40,0.6)]' : (tournament.status === "completed" ? 'bg-green-600/90 shadow-[0_0_30px_rgba(34,197,94,0.6)]' : 'bg-brand/90 shadow-[0_0_30px_rgba(230,57,70,0.6)]')} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <Play className="h-8 w-8 text-white ml-2 fill-current" />
                      </div>
                    </div>
                    <div className="absolute top-6 left-6 flex items-center gap-2">
                      {isLiveStreamActive ? (
                        <>
                          <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                          </span>
                          <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded uppercase tracking-widest shadow-lg">Live Now</span>
                        </>
                      ) : (
                        <>
                          <span className="relative flex h-3 w-3">
                            <span className={`relative inline-flex rounded-full h-3 w-3 ${tournament.status === "completed" ? "bg-green-500" : "bg-zinc-400"}`}></span>
                          </span>
                          <span className="bg-zinc-900/80 backdrop-blur-md border border-zinc-700 text-zinc-300 text-xs font-bold px-3 py-1 rounded uppercase tracking-widest shadow-lg">
                            {tournament.status === "completed" ? "VOD / Watch" : "Scheduled"}
                          </span>
                        </>
                      )}
                    </div>
                  </Link>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
