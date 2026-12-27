import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { getOrgBranding } from "@/lib/org-context";
import { ArrowLeft, Sparkles } from "lucide-react";
import { LeaderboardView } from "@/app/tournaments/[slug]/leaderboard/leaderboard-view";
import { getCachedTournamentStages } from "@/lib/cached-queries";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, game, banner_url")
    .eq("slug", slug)
    .single();

  if (!tournament) return { title: `${branding.orgName} - CHARUSAT SPOURAL` };

  const title = `${tournament.name} - ${branding.orgName} | CHARUSAT SPOURAL Leaderboard`;
  const description = `Check live standings and match points table for ${tournament.name} organized by ${branding.orgName} on CHARUSAT SPOURAL.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: `${branding.orgName} - CHARUSAT SPOURAL`,
      images: branding.logoUrl ? [{ url: branding.logoUrl }] : [],
    }
  };
}

export default async function OrgTournamentLeaderboardPage({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, point_system, is_multi_stage, org_id")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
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
    <div className="mx-auto max-w-6xl px-4 py-12 pt-20 relative overflow-hidden min-h-screen font-sans">
      <div className="mb-6 relative z-10">
        <Link 
          href={`/o/${orgSlug}/tournaments/${slug}`} 
          className="inline-flex items-center text-zinc-400 hover:text-white transition-colors text-sm font-bold uppercase tracking-wider font-sans"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to {tournament.name}
        </Link>
      </div>

      <div className="mb-10 text-center relative z-10">
        <div 
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider uppercase mb-3"
          style={{ backgroundColor: `${branding.primaryColor}15`, borderColor: `${branding.primaryColor}40`, color: branding.primaryColor }}
        >
          {branding.logoUrl && (
            <img src={branding.logoUrl} alt={branding.orgName} className="h-4 w-4 rounded-full object-cover" />
          )}
          <Sparkles className="h-3.5 w-3.5" />
          Live Standings
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none mb-2">
          {tournament.name} <span style={{ color: branding.primaryColor }}>Leaderboard</span>
        </h1>
        <p className="text-xs font-mono text-zinc-400">
          {tournament.name} - {branding.orgName} | CHARUSAT SPOURAL
        </p>
      </div>

      <div className="relative z-10">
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
