import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  Trophy,
  ArrowLeft,
  Users,
  Calendar,
  Crosshair,
  ShieldAlert,
  Flame,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Layers,
  Sparkles,
  MapPin,
  Clock,
  Swords
} from "lucide-react";
import { getPlacementPoints } from "@/lib/utils";
import { isAdminTournamentAccessAllowed } from "@/lib/admin-tournament-guard";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { QualificationBadge } from "@/components/tournaments/qualification-badge";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string; groupId: string }>;
}) {
  const { slug, groupId } = await params;
  const supabase = await createClient();

  const { data: group } = await supabase
    .from("stage_groups")
    .select("group_name, tournament_stages(stage_name, tournaments(name, slug, game, point_system))")
    .eq("id", groupId)
    .single();

  const metaTourney = (group?.tournament_stages as any)?.tournaments;
  if (!metaTourney || !isSpouralTournament(metaTourney)) {
    return { title: "Group Not Found | CHARUSAT SPOURAL Esports" };
  }

  const groupName = group?.group_name || "Group";
  const stageName = (group?.tournament_stages as any)?.stage_name || "Stage";
  const tourneyName = (group?.tournament_stages as any)?.tournaments?.name || "Tournament";

  return {
    title: `${groupName} — ${stageName} | ${tourneyName} | CHARUSAT SPOURAL Esports`,
    description: `Full standings, match schedules, qualified teams, and roster list for ${groupName} (${stageName}) in ${tourneyName}.`
  };
}

export default async function GroupDetailsPage({
  params
}: {
  params: Promise<{ slug: string; groupId: string }>;
}) {
  const { slug, groupId } = await params;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    notFound();
  }

  const supabase = createServiceClient();

  // 1. Fetch group details with its parent stage & tournament
  const { data: group, error: groupErr } = await supabase
    .from("stage_groups")
    .select(`
      id,
      group_name,
      group_order,
      whatsapp_group_link,
      stage_id,
      tournament_stages!inner (
        id,
        stage_name,
        stage_order,
        stage_type,
        status,
        qualify_count,
        tournament_id,
        tournaments!inner (
          id,
          name,
          slug,
          game,
          banner_url,
          status,
          point_system
        )
      )
    `)
    .eq("id", groupId)
    .single();

  if (groupErr || !group) {
    notFound();
  }

  const stage = group.tournament_stages as any;
  const tournament = stage.tournaments as any;

  if (tournament.slug !== slug || !isSpouralTournament(tournament)) {
    notFound();
  }

  // 2. Fetch all teams in this group
  const { data: groupTeams } = await supabase
    .from("stage_group_teams")
    .select(`
      id,
      team_id,
      seed,
      is_qualified,
      is_bye,
      is_wildcard,
      qualification_rank,
      total_points,
      total_kills,
      tournament_teams (
        id,
        team_name,
        logo_url,
        captain_name,
        room_slot,
        is_disqualified,
        disqualification_reason
      )
    `)
    .eq("stage_group_id", groupId)
    .order("seed", { ascending: true });

  const assignedTeamIds = (groupTeams || []).map((gt) => gt.team_id).filter(Boolean);

  // 3. Fetch matches scheduled specifically for this group or stage
  const { data: matches } = await supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, status, scheduled_time, match_day, stage_id, stage_group_id")
    .eq("tournament_id", tournament.id)
    .or(`stage_group_id.eq.${groupId},and(stage_id.eq.${stage.id},stage_group_id.is.null)`)
    .order("match_day", { ascending: true })
    .order("scheduled_time", { ascending: true });

  const matchIds = (matches || []).map((m) => m.id);

  // 4. Fetch match results and player kills for these matches
  const [matchResultsRes, playerResultsRes, playersRes] = await Promise.all([
    matchIds.length > 0
      ? supabase
          .from("match_results")
          .select("id, match_id, team_id, kills, placement, points, penalty_points, penalty_reason")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] }),
    matchIds.length > 0
      ? supabase
          .from("match_player_results")
          .select("id, match_id, player_id, team_id, kills, damage")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] }),
    assignedTeamIds.length > 0
      ? supabase
          .from("tournament_players")
          .select("id, player_name, tournament_team_id")
          .in("tournament_team_id", assignedTeamIds)
      : Promise.resolve({ data: [] })
  ]);

  const matchResults = matchResultsRes.data || [];
  const playerResults = playerResultsRes.data || [];
  const players = playersRes.data || [];

  // 5. Build Group Leaderboard Standings
  const teamStatsMap = new Map();
  (groupTeams || []).forEach((gt: any) => {
    const t = gt.tournament_teams;
    if (!t) return;
    teamStatsMap.set(t.id, {
      id: t.id,
      team_name: t.team_name,
      logo_url: t.logo_url,
      captain_name: t.captain_name,
      room_slot: t.room_slot,
      is_disqualified: t.is_disqualified,
      is_qualified: gt.is_qualified,
      qualification_rank: gt.qualification_rank,
      seed: gt.seed,
      total_kills: 0,
      total_placement_points: 0,
      total_points: 0,
      total_penalties: 0,
      matches_played: 0,
      round_results: {} as Record<string, any>
    });
  });

  matchResults.forEach((res) => {
    const team = teamStatsMap.get(res.team_id);
    if (!team) return;
    const match = (matches || []).find((m) => m.id === res.match_id);

    team.total_kills += res.kills || 0;
    team.total_placement_points += getPlacementPoints(res.placement || 0);
    team.total_points += res.points || 0;
    team.total_penalties += res.penalty_points || 0;
    team.matches_played += 1;

    if (match) {
      team.round_results[match.round_name] = {
        placement: res.placement,
        kills: res.kills,
        points: res.points
      };
    }
  });

  const standings = Array.from(teamStatsMap.values()).sort((a, b) => {
    if (a.is_disqualified && !b.is_disqualified) return 1;
    if (!a.is_disqualified && b.is_disqualified) return -1;
    if (b.total_points !== a.total_points) return b.total_points - a.total_points;
    if (b.total_placement_points !== a.total_placement_points) {
      return b.total_placement_points - a.total_placement_points;
    }
    return b.total_kills - a.total_kills;
  });

  // 6. Calculate Group MVP
  const playerStatsMap = new Map();
  players.forEach((p) => {
    const parentTeam = teamStatsMap.get(p.tournament_team_id);
    playerStatsMap.set(p.id, {
      ...p,
      team_name: parentTeam?.team_name || "Unknown Team",
      team_logo: parentTeam?.logo_url,
      total_kills: 0,
      total_damage: 0
    });
  });

  playerResults.forEach((pr) => {
    const p = playerStatsMap.get(pr.player_id);
    if (p) {
      p.total_kills += pr.kills || 0;
      p.total_damage += pr.damage || 0;
    }
  });

  const groupMvp =
    Array.from(playerStatsMap.values())
      .filter((p) => p.total_kills > 0)
      .sort((a, b) => b.total_kills - a.total_kills)[0] || null;

  const qualifyCutoff = stage.qualify_count || null;
  const qualifiedTeams = standings.filter(
    (t, idx) => t.is_qualified === true || (stage.status === "completed" && qualifyCutoff && idx < qualifyCutoff)
  );
  const completedMatches = (matches || []).filter((m) => m.status === "completed").length;
  const isGroupCompleted = stage.status === "completed" || (matches && matches.length > 0 && completedMatches === matches.length);

  return (
    <div className="min-h-screen bg-black text-white selection:bg-brand selection:text-white pb-24">
      {/* Header Banner */}
      <div className="relative border-b border-zinc-800/80 overflow-hidden pt-24 pb-12 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black">
        {tournament.banner_url && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-15 filter blur-sm pointer-events-none"
            style={{ backgroundImage: `url(${tournament.banner_url})` }}
          />
        )}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-brand/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <Link
              href={`/tournaments/${slug}`}
              className="inline-flex items-center text-xs font-mono font-bold uppercase tracking-wider text-zinc-400 hover:text-brand transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to {tournament.name}
            </Link>
            <span className="text-zinc-600">•</span>
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Stage {stage.stage_order}: {stage.stage_name}
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="px-2.5 py-1 rounded bg-brand/20 border border-brand/40 text-brand text-xs font-mono font-bold uppercase tracking-widest">
                  Stage {stage.stage_order}
                </span>
                <span
                  className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-widest ${
                    isGroupCompleted
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                  }`}
                >
                  {isGroupCompleted ? "Group Decided" : "Group in Progress"}
                </span>
                <span className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-300 text-xs font-mono font-bold uppercase tracking-widest">
                  Stage: {stage.status}
                </span>
              </div>
              <h1 className="text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-white flex items-center gap-3 font-orbitron">
                {group.group_name}
              </h1>
              <p className="mt-2 text-zinc-400 text-sm font-sans max-w-2xl">
                Official group stage overview for {tournament.name}. View all registered squads, match timings, live leaderboard, and advancing teams.
              </p>
            </div>

            {group.whatsapp_group_link && (
              <a
                href={group.whatsapp_group_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#25D366] hover:bg-[#1DA851] text-black font-bold uppercase text-xs tracking-wider transition-all shadow-lg shadow-[#25D366]/20 shrink-0"
              >
                Join {group.group_name} WhatsApp Group →
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 space-y-12">
        {/* Metric Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass-card p-5 border border-zinc-800/80 rounded-xl flex flex-col justify-center items-center text-center">
            <Users className="h-6 w-6 text-brand mb-2" />
            <p className="text-3xl font-extrabold text-white font-orbitron">{standings.length}</p>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">Teams In Group</p>
          </div>

          <div className="glass-card p-5 border border-zinc-800/80 rounded-xl flex flex-col justify-center items-center text-center">
            <Swords className="h-6 w-6 text-yellow-500 mb-2" />
            <p className="text-3xl font-extrabold text-white font-orbitron">
              {completedMatches} <span className="text-sm text-zinc-500 font-sans">/ {matches?.length || 0}</span>
            </p>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">Matches Played</p>
          </div>

          <div className="glass-card p-5 border border-zinc-800/80 rounded-xl flex flex-col justify-center items-center text-center">
            <Trophy className="h-6 w-6 text-emerald-400 mb-2" />
            <p className="text-3xl font-extrabold text-white font-orbitron">
              {qualifyCutoff ? `Top ${qualifyCutoff}` : "Final"}
            </p>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">Qualification Cutoff</p>
          </div>

          <div className="glass-card p-5 border border-zinc-800/80 rounded-xl flex flex-col justify-center items-center text-center">
            <CheckCircle2 className="h-6 w-6 text-emerald-400 mb-2" />
            <p className="text-3xl font-extrabold text-white font-orbitron">
              {qualifiedTeams.length}
            </p>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">Qualified Teams</p>
          </div>
        </div>

        {/* Group MVP Spotlight */}
        {groupMvp && (
          <section className="animate-fade-in-up">
            <div className="relative rounded-2xl overflow-hidden border border-brand/40 bg-gradient-to-r from-brand/10 via-zinc-950 to-zinc-950 p-6 md:p-8 backdrop-blur-xl shadow-2xl">
              <div className="absolute top-0 right-0 w-80 h-80 bg-brand/10 rounded-full blur-[90px] pointer-events-none" />
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
                <div className="flex items-center gap-5">
                  <div className="relative">
                    <div className="h-20 w-20 rounded-2xl bg-zinc-900 border-2 border-brand/50 flex items-center justify-center overflow-hidden shadow-xl">
                      {groupMvp.team_logo ? (
                        <img
                          src={groupMvp.team_logo}
                          alt={groupMvp.player_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Flame className="h-10 w-10 text-brand" />
                      )}
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-brand text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border-2 border-zinc-950 font-mono">
                      MVP
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-brand uppercase tracking-widest block mb-1">
                      {group.group_name} • Top Fragging Player
                    </span>
                    <h3 className="text-3xl font-extrabold uppercase text-white tracking-wide font-orbitron">
                      {groupMvp.player_name}
                    </h3>
                    <span className="text-sm font-sans text-zinc-400">{groupMvp.team_name}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-6 py-4 flex flex-col items-center justify-center min-w-[130px]">
                    <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest mb-1">
                      Total Kills
                    </span>
                    <span className="text-4xl font-extrabold text-brand font-orbitron">
                      {groupMvp.total_kills}
                    </span>
                  </div>
                  {groupMvp.total_damage > 0 && (
                    <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl px-6 py-4 flex flex-col items-center justify-center min-w-[130px]">
                      <span className="text-[10px] font-mono text-zinc-500 font-bold uppercase tracking-widest mb-1">
                        Damage
                      </span>
                      <span className="text-4xl font-extrabold text-white font-orbitron">
                        {groupMvp.total_damage}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Advancing / Qualified Teams (Hero Callout if completed or teams locked) */}
        {qualifiedTeams.length > 0 && (
          <section className="animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              <h2 className="text-2xl font-extrabold uppercase tracking-wide text-white">
                Qualified Teams ({qualifiedTeams.length})
              </h2>
            </div>
            <p className="text-xs text-zinc-400 mb-6 font-sans">
              These squads have secured their spot and advance to the next tournament stage.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {qualifiedTeams.map((team, idx) => (
                <div
                  key={team.id}
                  className="glass-card p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 flex items-center justify-between gap-3 shadow-lg shadow-emerald-950/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {team.logo_url ? (
                      <img
                        src={team.logo_url}
                        alt={team.team_name}
                        className="h-10 w-10 rounded-full border border-emerald-500/40 object-cover bg-zinc-900 shrink-0"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-zinc-800 border border-emerald-500/40 flex items-center justify-center text-xs font-bold text-emerald-400 shrink-0">
                        {team.team_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold uppercase text-white truncate tracking-wide">
                        {team.team_name}
                      </p>
                      <p className="text-[10px] font-mono text-emerald-400">
                        Rank #{idx + 1} • {team.total_points} Pts
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 border border-emerald-500/30">
                    ADVANCED
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Group Leaderboard Table */}
        <section className="space-y-4 animate-fade-in-up">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-extrabold uppercase tracking-wide text-white flex items-center gap-2">
                <Crosshair className="h-6 w-6 text-brand" /> {group.group_name} Standings
              </h2>
              <p className="text-xs text-zinc-400 font-sans mt-1">
                {qualifyCutoff
                  ? `Top ${qualifyCutoff} teams in this group qualify for the next stage.`
                  : "All teams compete for the stage championship."}
              </p>
            </div>
            <Link
              href={`/tournaments/${slug}/leaderboard?stageId=${stage.id}&groupId=${groupId}`}
              className="text-xs font-mono font-bold uppercase tracking-wider text-brand hover:underline"
            >
              Full Detailed Leaderboard →
            </Link>
          </div>

          <div className="glass-card rounded-xl border border-zinc-800/80 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm font-sans">
                <thead className="border-b border-zinc-800 bg-zinc-950/80 uppercase font-mono tracking-wider text-zinc-400 text-xs font-bold">
                  <tr>
                    <th className="px-6 py-4 text-center w-16">Rank</th>
                    <th className="px-6 py-4">Team</th>
                    <th className="px-6 py-4 text-center">Matches</th>
                    <th className="px-6 py-4 text-center">Kills</th>
                    <th className="px-6 py-4 text-center">Placement Pts</th>
                    <th className="px-6 py-4 text-right text-brand">Total Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-900/60 font-mono text-sm">
                  {standings.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-sans">
                        <Users className="h-8 w-8 mx-auto mb-2 text-zinc-600 opacity-60" />
                        <p className="font-semibold text-zinc-400">No teams assigned to this group yet.</p>
                        <p className="text-xs text-zinc-600 mt-1">Teams will appear here once the group draw is generated.</p>
                      </td>
                    </tr>
                  ) : (
                    standings.map((entry, index) => {
                    const rank = index + 1;
                    const isCutoffLine = qualifyCutoff && rank === qualifyCutoff;
                    const isAdvancing = qualifyCutoff ? rank <= qualifyCutoff : false;

                    return (
                      <tr
                        key={entry.id}
                        className={`transition-colors hover:bg-zinc-900/40 ${
                          entry.is_disqualified
                            ? "bg-red-950/20 opacity-60"
                            : rank === 1
                            ? "bg-yellow-500/[0.04]"
                            : isAdvancing
                            ? "bg-emerald-500/[0.02]"
                            : ""
                        } ${isCutoffLine ? "border-b-2 border-emerald-500/50" : ""}`}
                      >
                        <td className="px-6 py-4 text-center font-bold">
                          {entry.is_disqualified ? (
                            <span className="text-red-400 text-xs">DQ</span>
                          ) : rank === 1 ? (
                            <Trophy className="h-5 w-5 text-yellow-500 mx-auto" />
                          ) : (
                            <span className={isAdvancing ? "text-emerald-400 font-bold" : "text-zinc-400"}>
                              #{rank}
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 font-sans font-bold text-zinc-200">
                          <div className="flex items-center gap-3">
                            {entry.logo_url ? (
                              <img
                                src={entry.logo_url}
                                alt={entry.team_name}
                                className="h-8 w-8 rounded-full border border-zinc-800 object-cover bg-zinc-900"
                              />
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs text-zinc-400 font-bold border border-zinc-700">
                                {entry.team_name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={entry.is_disqualified ? "line-through text-zinc-500" : ""}>
                                  {entry.team_name}
                                </span>
                                <QualificationBadge
                                  rank={rank}
                                  cutoff={qualifyCutoff || 0}
                                  isQualified={entry.is_qualified}
                                  isDisqualified={entry.is_disqualified || false}
                                  isWildcard={entry.is_wildcard || false}
                                  compact
                                />
                              </div>
                              {entry.captain_name && (
                                <span className="text-[11px] font-normal text-zinc-500 block font-sans">
                                  Capt: {entry.captain_name}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4 text-center text-zinc-300">{entry.matches_played}</td>
                        <td className="px-6 py-4 text-center text-zinc-300">{entry.total_kills}</td>
                        <td className="px-6 py-4 text-center text-zinc-300">{entry.total_placement_points}</td>
                        <td className="px-6 py-4 font-bold text-right text-brand text-base">
                          {entry.total_points}
                          {!!entry.total_penalties && entry.total_penalties > 0 && (
                            <span className="text-[10px] text-red-400 block font-sans">
                              -{entry.total_penalties} Penalty
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Group Matches & Schedule */}
        <section className="space-y-4 animate-fade-in-up">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-extrabold uppercase tracking-wide text-white flex items-center gap-2">
              <Calendar className="h-6 w-6 text-brand" /> {group.group_name} Match Schedule
            </h2>
            <Link
              href={`/tournaments/${slug}/matches`}
              className="text-xs font-mono font-bold uppercase tracking-wider text-brand hover:underline"
            >
              All Tournament Matches →
            </Link>
          </div>

          {(!matches || matches.length === 0) ? (
            <div className="glass-card p-8 rounded-xl border border-zinc-800 text-center">
              <Calendar className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                No Matches Scheduled For This Group Yet
              </p>
              <p className="text-xs text-zinc-500 mt-1 font-sans">
                The tournament admin will publish round timings and map rotations soon.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {matches.map((m) => {
                const lowerMap = m.map_name.toLowerCase();
                let bgStyle = {};
                if (tournament.game === "BGMI") {
                  if (lowerMap === "erangel" || lowerMap === "erangle") {
                    bgStyle = { backgroundImage: "url(/logos/map/erangel.jpg)" };
                  } else if (lowerMap === "miramar") {
                    bgStyle = { backgroundImage: "url(/logos/map/miramar.jpg)" };
                  } else if (lowerMap === "rondo") {
                    bgStyle = { backgroundImage: "url(/logos/map/rondo.jpg)" };
                  }
                } else if (tournament.game === "Free Fire") {
                  if (lowerMap === "bermuda") {
                    bgStyle = { backgroundImage: "url(/logos/map/bermuda.webp)" };
                  } else if (lowerMap === "purgatory") {
                    bgStyle = { backgroundImage: "url(/logos/map/purgatory.webp)" };
                  }
                }

                return (
                  <div
                    key={m.id}
                    className="relative group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-6 flex flex-col bg-cover bg-center min-h-[170px]"
                    style={bgStyle}
                  >
                    <div className="absolute inset-0 bg-black/70 group-hover:bg-black/60 transition-colors" />
                    <div className="relative z-10 flex flex-col h-full">
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${
                            m.status === "completed"
                              ? "bg-zinc-800 text-zinc-400 border-zinc-700"
                              : m.status === "active"
                              ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40 animate-pulse"
                              : "bg-brand/10 text-brand border-brand/30"
                          }`}
                        >
                          {m.status}
                        </span>
                        {m.scheduled_time && (
                          <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(m.scheduled_time).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-bold uppercase text-white tracking-wide mb-auto">
                        {m.round_name}
                      </h3>

                      <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400 mt-4">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          <span className="font-bold text-white uppercase">{m.map_name}</span>
                        </div>
                        {m.match_day && (
                          <span className="text-zinc-500 uppercase">Day {m.match_day}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* All Teams Roster Section */}
        <section className="space-y-4 animate-fade-in-up">
          <h2 className="text-2xl font-extrabold uppercase tracking-wide text-white flex items-center gap-2">
            <Users className="h-6 w-6 text-brand" /> Team Rosters ({standings.length})
          </h2>
          <p className="text-xs text-zinc-400 font-sans">
            Complete list of confirmed teams assigned to this group.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {standings.map((team, idx) => (
              <div
                key={team.id}
                className="glass-card p-4 rounded-xl border border-zinc-800 flex items-center gap-3.5 hover:border-zinc-700 transition-colors"
              >
                {team.logo_url ? (
                  <img
                    src={team.logo_url}
                    alt={team.team_name}
                    className="h-10 w-10 rounded-full border border-zinc-800 object-cover bg-zinc-900 shrink-0"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-400 shrink-0">
                    {team.team_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold uppercase text-white truncate tracking-wide">
                    {team.team_name}
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500">
                    Seed #{team.seed || idx + 1} {team.captain_name ? `• ${team.captain_name}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
