import { submitMatchScore } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { ScoreForm } from "./score-form";

export const dynamic = "force-dynamic";

export default async function MatchScorePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const supabase = createServiceClient();
  
  const { data: match } = await supabase
    .from("tournament_matches")
    .select("id, tournament_id, map_name, round_name, status, tournaments(id, name, slug, point_system)")
    .eq("id", resolvedParams.id)
    .single();

  if (!match || !isSpouralTournament((match as any).tournaments)) return notFound();

  // If match is assigned to a stage group, only show teams in that group
  let stageGroupTeamIds: string[] | null = null;
  if ((match as any).stage_group_id) {
    const { data: grpTeams } = await supabase
      .from("stage_group_teams")
      .select("team_id")
      .eq("stage_group_id", (match as any).stage_group_id);
    if (grpTeams && grpTeams.length > 0) {
      stageGroupTeamIds = grpTeams.map((gt) => gt.team_id);
    }
  }

  let teamsQuery = supabase
    .from("tournament_teams")
    .select("id, team_name, room_slot, is_disqualified, disqualification_reason")
    .eq("tournament_id", match.tournament_id)
    .eq("payment_status", "verified");

  if (stageGroupTeamIds && stageGroupTeamIds.length > 0) {
    teamsQuery = teamsQuery.in("id", stageGroupTeamIds);
  }

  const [
    { data: teams },
    { data: teamResults },
    { data: playerResults }
  ] = await Promise.all([
    teamsQuery.order("room_slot", { ascending: true, nullsFirst: false }),
    supabase
      .from("match_results")
      .select("id, team_id, kills, placement, points, penalty_points, penalty_reason")
      .eq("match_id", match.id),
    supabase
      .from("match_player_results")
      .select("id, team_id, player_id, kills")
      .eq("match_id", match.id)
  ]);

  console.log("FETCHED TEAM RESULTS FOR MATCH:", match.id, teamResults);

  const { data: players } = await supabase
    .from("tournament_players")
    .select("id, player_name, tournament_team_id, is_disqualified, disqualification_reason")
    .in("tournament_team_id", teams?.map(t => t.id) || []);

  return (
    <div className="p-6 md:p-10 w-full">
      <div className="mb-8">
        <Link href={`/admin/tournaments/${match.tournament_id}?tab=matches`} className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Matches
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Enter Match Scores</h1>
        <p className="text-zinc-400 font-sans mt-2">{(match.tournaments as any)?.name} • {match.round_name}</p>
      </div>

      <ScoreForm 
        matchId={match.id}
        matchStatus={match.status}
        pointSystem={(match.tournaments as any)?.point_system}
        tournamentSlug={(match.tournaments as any)?.slug || ""}
        teams={teams || []}
        players={players || []}
        initialTeamResults={teamResults || []}
        initialPlayerResults={playerResults || []}
      />
    </div>
  );
}
