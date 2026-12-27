import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, Sparkles } from "lucide-react";
import { LeaderboardView } from "./leaderboard-view";
import { isAdminTournamentAccessAllowed } from "@/lib/admin-tournament-guard";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { getCachedTournamentStages } from "@/lib/cached-queries";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    return { title: "Leaderboard Not Found | CHARUSAT SPOURAL Esports" };
  }

  const supabase = await createClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, slug, game, banner_url, point_system")
    .eq("slug", slug)
    .single();
  
  if (!tournament || !isSpouralTournament(tournament)) return { title: "Leaderboard Not Found | CHARUSAT SPOURAL Esports" };
  
  const title = `${tournament.name} (${tournament.game}) Live Leaderboard & Standings | CHARUSAT SPOURAL Esports`;
  const description = `Check the live team standings, match points table, and rankings for ${tournament.name} on CHARUSAT SPOURAL Esports.`;
  let banner = tournament.banner_url || "/logos/charusat-logo.svg";
  if (banner && !banner.startsWith("http://") && !banner.startsWith("https://")) {
    banner = `https://www.charusat.ac.in${banner.startsWith("/") ? "" : "/"}${banner}`;
  }
  
  const keywords = [
    // Leaderboard variations
    `${tournament.name} leaderboard`,
    `${tournament.name} standings`,
    `${tournament.name} points table`,
    `${tournament.name} rankings`,
    `${tournament.name} top teams`,
    `${tournament.name} results`,
    `${tournament.name} team points`,
    `${tournament.name} total kills`,
    
    // Game and general
    tournament.game,
    `${tournament.game} leaderboard`,
    `${tournament.game} points table`,
    `${tournament.game} standings`,
    "live esports standings",
    "tournament overall rankings",
    "CHARUSAT SPOURAL standings",
    "CHARUSAT SPOURAL",
    "CHARUSAT SPOURAL Esports",
    `CHARUSAT SPOURAL ${tournament.name} standings`
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `https://www.charusat.ac.in/tournaments/${slug}/leaderboard`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.charusat.ac.in/tournaments/${slug}/leaderboard`,
      siteName: "CHARUSAT SPOURAL Esports",
      images: [
        {
          url: banner,
          secureUrl: banner,
          width: 1200,
          height: 675,
          alt: `${tournament.name} Leaderboard Poster`,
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

export default async function TournamentLeaderboardPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    notFound();
  }

  const supabase = await createClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, point_system, is_multi_stage")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament || !isSpouralTournament(tournament)) {
    notFound();
  }

  const [
    { data: teams },
    { data: matches },
    stages
  ] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("id, team_name, logo_url, registration_id, is_disqualified, disqualification_reason")
      .eq("tournament_id", tournament.id)
      .eq("payment_status", "verified"),
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, match_day, stage_id, stage_group_id")
      .eq("tournament_id", tournament.id)
      .in("status", ["completed", "active"]),
    getCachedTournamentStages(tournament.id)
  ]);

  const teamIds = teams?.map((t) => t.id) || [];
  const matchIds = matches?.map(m => m.id) || [];
  
  const [matchResultsRes, playersRes, playerResultsRes] = await Promise.all([
    matchIds.length > 0
      ? supabase
          .from("match_results")
          .select("match_id, team_id, kills, placement, points, penalty_points, penalty_reason")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] as any[] }),
    teamIds.length > 0
      ? supabase
          .from("tournament_players")
          .select("id, player_name, tournament_team_id, is_disqualified")
          .in("tournament_team_id", teamIds)
      : Promise.resolve({ data: [] as any[] }),
    matchIds.length > 0
      ? supabase
          .from("match_player_results")
          .select("match_id, team_id, player_id, kills")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const matchResults = matchResultsRes.data || [];
  const players = playersRes.data || [];
  const playerResults = playerResultsRes.data || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 pt-24 relative overflow-hidden min-h-screen">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="mb-6 relative z-10 animate-fade-in-up">
        <Link href={`/tournaments/${slug}`} className="inline-flex items-center text-zinc-400 hover:text-brand transition-colors text-sm font-bold uppercase tracking-wider font-sans">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to {tournament.name}
        </Link>
      </div>

      <div className="mb-10 text-center relative z-10 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-3 animate-pulse-glow">
          <Sparkles className="h-3.5 w-3.5" />
          Live Standings
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none">
          {tournament.name} <span className="text-brand">Leaderboard</span>
        </h1>
        <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-sm font-sans">
          Points are automatically calculated based on the standard competitive scoring system.
        </p>
      </div>

      <div className="relative z-10 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
        <LeaderboardView 
          tournament={tournament}
          teams={teams || []}
          matches={matches || []}
          matchResults={matchResults}
          players={players}
          playerResults={playerResults}
          stages={stages || []}
        />
      </div>
    </div>
  );
}
