import { createServiceClient } from "@/lib/supabase/server";
import { requirePlatformAdmin } from "@/lib/admin-guard";
import { isSpouralTournament } from "@/lib/tournament-scope";
import Link from "next/link";
import { ArrowLeft, Layers, ShieldCheck, History } from "lucide-react";
import { StagePipelineEditor } from "./stage-pipeline-editor";
import { AuditLogViewer } from "./audit-log-viewer";
import { getAuditLogs } from "@/app/actions/stage-actions";

interface QualifierPageProps {
  params: Promise<{ id: string }>;
}

export default async function TournamentQualifierPage({ params }: QualifierPageProps) {
  const { id: tournamentId } = await params;
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // 1. Fetch tournament info
  const { data: tournament, error: tourneyErr } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, is_multi_stage, point_system")
    .eq("id", tournamentId)
    .single();

  if (tourneyErr || !tournament || !isSpouralTournament(tournament)) {
    return (
      <div className="p-8 text-center text-zinc-400">
        Tournament not found.
      </div>
    );
  }

  // 1b. Fetch verified teams, players, and all tournament matches + results
  const [teamsRes, matchesRes] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("id")
      .eq("tournament_id", tournamentId)
      .eq("payment_status", "verified")
      .eq("is_disqualified", false),
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, stage_id, stage_group_id, room_id, room_pass")
      .eq("tournament_id", tournamentId)
      .order("created_at", { ascending: true }),
  ]);

  const verifiedTeamIds = (teamsRes.data || []).map((t: any) => t.id);
  const verifiedTeamsCount = verifiedTeamIds.length;
  const rawMatches = matchesRes.data || [];
  const matchIds = rawMatches.map((m: any) => m.id);

  const [playersRes, matchResultsRes, playerResultsRes] = await Promise.all([
    verifiedTeamIds.length > 0
      ? supabase
          .from("tournament_players")
          .select("id, player_name, tournament_team_id, is_disqualified")
          .in("tournament_team_id", verifiedTeamIds)
      : Promise.resolve({ data: [] as any[] }),
    matchIds.length > 0
      ? supabase
          .from("match_results")
          .select("match_id, team_id, kills, placement, points, penalty_points, penalty_reason")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] as any[] }),
    matchIds.length > 0
      ? supabase
          .from("match_player_results")
          .select("match_id, team_id, player_id, kills")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  // 2. Fetch stages with groups and group teams
  const { data: stages } = await supabase
    .from("tournament_stages")
    .select(`
      id,
      stage_order,
      stage_name,
      stage_type,
      status,
      teams_per_group,
      qualify_count,
      seeding_method,
      points_carry_forward,
      stage_groups (
        id,
        group_name,
        group_order,
        stage_group_teams (
          id,
          team_id,
          seed,
          total_points,
          total_kills,
          wwcd_count,
          best_match_score,
          is_qualified,
          tournament_teams (
            team_name,
            logo_url,
            is_disqualified
          )
        )
      )
    `)
    .eq("tournament_id", tournamentId)
    .order("stage_order", { ascending: true });

  // Map into structured props
  const formattedStages = (stages || []).map((s: any) => ({
    id: s.id,
    stage_order: s.stage_order,
    stage_name: s.stage_name,
    stage_type: s.stage_type,
    status: s.status,
    teams_per_group: s.teams_per_group,
    qualify_count: s.qualify_count,
    seeding_method: s.seeding_method,
    points_carry_forward: s.points_carry_forward,
    groups: (s.stage_groups || []).map((g: any) => ({
      id: g.id,
      group_name: g.group_name,
      group_order: g.group_order,
      teams: (g.stage_group_teams || []).map((t: any) => ({
        id: t.id,
        team_id: t.team_id,
        seed: t.seed,
        total_points: t.total_points || 0,
        total_kills: t.total_kills || 0,
        wwcd_count: t.wwcd_count || 0,
        best_match_score: t.best_match_score || 0,
        is_qualified: t.is_qualified,
        is_disqualified: t.tournament_teams?.is_disqualified || false,
        team_name: t.tournament_teams?.team_name || "Unknown",
        logo_url: t.tournament_teams?.logo_url || null,
      })),
    })),
  }));

  // Map matches
  const formattedMatches = rawMatches.map((m: any) => ({
    id: m.id,
    stage_id: m.stage_id,
    stage_group_id: m.stage_group_id,
    round_name: m.round_name,
    map_name: m.map_name,
    status: m.status as "pending" | "active" | "completed",
    room_id: m.room_id,
    room_pass: m.room_pass,
    is_verified: m.status === "completed", // Verified if completed in baseline schema
  }));

  // 3. Fetch initial audit logs for this tournament
  const auditRes = await getAuditLogs({ tournamentId, pageSize: 25 });

  return (
    <div className="min-h-screen bg-black text-zinc-100 p-6 max-w-7xl mx-auto space-y-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/tournaments/${tournamentId}`}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-500" />
              Qualifier Manager — {tournament.name}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Multi-Stage Esports Tournament Engine & Progression Orchestration
            </p>
          </div>
        </div>

        <Link
          href={`/tournaments/${tournament.slug}`}
          target="_blank"
          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-zinc-700 hover:bg-zinc-800 text-zinc-300 transition-colors"
        >
          View Public Page
        </Link>
      </div>

      {/* Main Pipeline Editor with Cockpit Architecture */}
      <StagePipelineEditor
        tournamentId={tournamentId}
        tournamentName={tournament.name}
        tournamentStatus={tournament.status}
        verifiedTeamsCount={verifiedTeamsCount}
        initialStages={formattedStages}
        initialMatches={formattedMatches}
        pointSystem={tournament.point_system}
        players={playersRes.data || []}
        initialMatchResults={matchResultsRes.data || []}
        initialPlayerResults={playerResultsRes.data || []}
      />

      {/* Audit Log Trail Panel */}
      <div className="pt-4">
        <AuditLogViewer
          initialLogs={auditRes.logs as any}
          totalLogs={auditRes.total}
          tournamentId={tournamentId}
        />
      </div>
    </div>
  );
}
