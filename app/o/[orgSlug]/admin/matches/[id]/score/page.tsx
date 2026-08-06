import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/server";
import { getOrgAdminContext } from "@/lib/org-guard";
import { ScoreForm } from "@/app/admin/matches/[id]/score/score-form";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; id: string }>;
}

export default async function OrgMatchScorePage({ params }: Props) {
  const { orgSlug, id: matchId } = await params;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();
  
  const { data: match } = await supabase
    .from("tournament_matches")
    .select("id, tournament_id, map_name, round_name, status, tournaments!inner(id, name, slug, org_id, point_system)")
    .eq("id", matchId)
    .single();

  if (!match || !match.tournaments) return notFound();

  const tournament = match.tournaments as any;

  if (tournament.org_id !== adminCtx.org.id) {
    notFound();
  }

  const [
    { data: teams },
    { data: teamResults },
    { data: playerResults }
  ] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("id, team_name, room_slot, logo_url, is_disqualified, disqualification_reason")
      .eq("tournament_id", match.tournament_id)
      .eq("payment_status", "verified")
      .order("room_slot", { ascending: true, nullsFirst: false }),
    supabase
      .from("match_results")
      .select("id, team_id, kills, placement, points, penalty_points, penalty_reason")
      .eq("match_id", match.id),
    supabase
      .from("match_player_results")
      .select("id, team_id, player_id, kills")
      .eq("match_id", match.id)
  ]);

  const { data: players } = await supabase
    .from("tournament_players")
    .select("id, player_name, tournament_team_id, is_disqualified, disqualification_reason")
    .in("tournament_team_id", teams?.map(t => t.id) || []);

  return (
    <div className="p-6 md:p-10 w-full max-w-7xl mx-auto font-sans">
      <div className="mb-8">
        <Link 
          href={`/o/${orgSlug}/admin/tournaments/${match.tournament_id}?tab=matches`} 
          className="inline-flex items-center text-xs text-zinc-500 hover:text-white transition-colors mb-4 font-mono uppercase tracking-widest"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Scheduled Matches
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Enter Match Scores</h1>
        <p className="text-zinc-400 font-sans text-sm mt-1">
          {tournament.name} • <span className="text-brand font-bold">{match.round_name}</span> (Map: {match.map_name || 'TBA'})
        </p>
      </div>

      <ScoreForm
        matchId={match.id}
        matchStatus={match.status}
        pointSystem={tournament.point_system}
        tournamentSlug={tournament.slug}
        teams={teams || []}
        players={(players || []).map(p => ({ ...p, player_name: p.player_name || "" }))}
        initialTeamResults={teamResults || []}
        initialPlayerResults={playerResults || []}
      />
    </div>
  );
}
