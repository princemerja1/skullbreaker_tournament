import { createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, Calendar, Trophy, Users, ShieldAlert, Tv, ExternalLink, Edit2 } from "lucide-react";
import Link from "next/link";
import { OrgPrizeDistributionEditor } from "./org-prize-editor";
import { OrgTournamentStatusSelector } from "./org-status-selector";
import { OrgCreateMatchForm } from "./org-create-match-form";
import { OrgTeamDQAction } from "@/components/org/org-team-dq-action";
import { PlayerDQAction } from "@/components/admin/player-dq-action";
import { VerifyPaymentAction } from "@/components/admin/verify-payment-action";
import { RealignSlotsAction } from "@/components/admin/realign-slots-action";
import { OrgUpdateMatchTimeForm, OrgDeleteMatchAction } from "./org-match-actions";

import { TournamentAnalyticsTab } from "@/components/admin/tournament-analytics/tournament-analytics-tab";
import { BarChart3 } from "lucide-react";
import { hasOrgPermission } from "@/lib/org-permissions";
import { OrgDeleteTournamentModal } from "@/components/org/org-delete-tournament-modal";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; id: string }>;
}

export default async function OrgAdminTournamentDashboardPage({ params }: Props) {
  const { orgSlug, id } = await params;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();

  // Fetch Tournament belonging to this organization
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, game, status, max_teams, prize_pool, entry_fee, cost_of_organising, start_date, description, prize_distribution, is_multiple_days, slug, org_id")
    .eq("id", id)
    .eq("org_id", adminCtx.org.id)
    .single();

  if (!tournament) return notFound();

  const [
    { data: teams },
    { data: matches },
    { data: players }
  ] = await Promise.all([
    supabase
      .from("tournament_teams")
      .select("*")
      .eq("tournament_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, scheduled_time, room_id, room_pass, match_day")
      .eq("tournament_id", id)
      .order("match_day", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("tournament_players")
      .select("id, tournament_team_id, player_name, is_substitute, is_disqualified, tournament_teams!inner(tournament_id)")
      .eq("tournament_teams.tournament_id", id)
  ]);

  const matchIds = (matches || []).map((m) => m.id);

  const [matchResultsRes, matchPlayerResultsRes] = await Promise.all([
    matchIds.length > 0
      ? supabase
          .from("match_results")
          .select("id, match_id, team_id, placement, kills, points")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] }),
    matchIds.length > 0
      ? supabase
          .from("match_player_results")
          .select("id, match_id, player_id, kills, damage")
          .in("match_id", matchIds)
      : Promise.resolve({ data: [] }),
  ]);

  const matchResults = matchResultsRes.data || [];
  const matchPlayerResults = matchPlayerResultsRes.data || [];

  const sortedMatches = matches ? [...matches].sort((a, b) => {
    if (tournament.is_multiple_days) {
      const aDay = a.match_day || 1;
      const bDay = b.match_day || 1;
      if (aDay !== bDay) {
        return aDay - bDay;
      }
    }
    if (!a.scheduled_time && !b.scheduled_time) return 0;
    if (!a.scheduled_time) return 1;
    if (!b.scheduled_time) return -1;
    return new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime();
  }) : [];

  const pendingTeams = teams?.filter(t => t.payment_status === 'pending') || [];
  const verifiedTeams = (teams?.filter(t => t.payment_status === 'verified') || []).sort((a, b) => {
    if (a.room_slot != null && b.room_slot != null) return a.room_slot - b.room_slot;
    if (a.room_slot != null) return -1;
    if (b.room_slot != null) return 1;
    return 0;
  });

  const canDelete = hasOrgPermission(adminCtx.role, "delete_tournament");
  const hasOverlayFeature = !!(adminCtx.org?.features as any)?.obs_overlays;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto font-sans">
      <div className="mb-8">
        <Link 
          href={`/o/${orgSlug}/admin/tournaments`} 
          className="inline-flex items-center text-xs text-zinc-500 hover:text-white transition-colors mb-4 font-mono uppercase tracking-widest"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournaments
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border ${
                tournament.status === 'registration' ? 'bg-brand/10 text-brand border-brand/20' : 
                tournament.status === 'ongoing' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
                'bg-zinc-800 text-zinc-400 border-zinc-700'
              }`}>
                {tournament.status}
              </span>
              <span className="text-xs text-brand font-bold tracking-widest uppercase bg-brand/10 px-2 py-0.5 border border-brand/20">
                {tournament.game}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold uppercase text-white tracking-widest">{tournament.name}</h1>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/o/${orgSlug}/admin/tournaments/${tournament.id}/edit`}>
              <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white font-mono text-xs gap-1.5">
                <Edit2 className="h-3.5 w-3.5 text-brand" /> Edit Details
              </Button>
            </Link>
            <Link href={`/o/${orgSlug}/tournaments/${tournament.slug}`} target="_blank">
              <Button variant="outline" size="sm" className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white font-mono text-xs gap-1">
                Public Page <ExternalLink className="h-3 w-3" />
              </Button>
            </Link>
            {canDelete && (
              <OrgDeleteTournamentModal
                tournamentId={tournament.id}
                tournamentName={tournament.name}
                orgSlug={orgSlug}
                verifiedCount={verifiedTeams.length}
                triggerVariant="button"
              />
            )}
            <OrgTournamentStatusSelector 
              tournamentId={tournament.id} 
              currentStatus={tournament.status} 
            />
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="bg-zinc-900/50 border border-zinc-800 mb-8 p-1 flex overflow-x-auto scrollbar-none">
          <TabsTrigger value="overview" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Overview</TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Analytics & Intelligence
          </TabsTrigger>
          <TabsTrigger value="teams" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">
            Teams ({teams?.length || 0})
            {pendingTeams.length > 0 && <span className="ml-2 bg-red-500 text-white px-1.5 py-0.5 rounded text-[10px]">{pendingTeams.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="matches" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Matches & Schedule</TabsTrigger>
          {hasOverlayFeature && (
            <TabsTrigger value="overlays" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">OBS Overlays</TabsTrigger>
          )}
          <TabsTrigger value="settings" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Prizes & Rules</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center rounded-xl">
              <Users className="h-8 w-8 text-brand mb-2" />
              <p className="text-3xl font-bold text-white">{verifiedTeams.length} / {tournament.max_teams}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Verified Teams</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center rounded-xl">
              <Trophy className="h-8 w-8 text-yellow-500 mb-2" />
              <p className="text-3xl font-bold text-white">{tournament.prize_pool || "TBA"}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Prize Pool</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center rounded-xl">
              <Calendar className="h-8 w-8 text-blue-500 mb-2" />
              <p className="text-lg font-bold text-white">{tournament.start_date ? formatDateTime(tournament.start_date) : "TBA"}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Start Date</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center rounded-xl">
              <ShieldAlert className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-3xl font-bold text-white">{pendingTeams.length}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Pending Action</p>
            </div>
          </div>
          <div className="glass-card p-6 border border-zinc-800 rounded-xl">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-4">Description & Format</h3>
            <p className="text-zinc-300 font-sans whitespace-pre-wrap">{tournament.description || "No description provided."}</p>
          </div>
        </TabsContent>

        {/* ANALYTICS & INTELLIGENCE TAB */}
        <TabsContent value="analytics" className="space-y-6">
          <TournamentAnalyticsTab
            tournament={tournament as any}
            teams={teams || []}
            players={players || []}
            matches={matches || []}
            matchResults={matchResults}
            matchPlayerResults={matchPlayerResults}
          />
        </TabsContent>

        {/* SETTINGS TAB */}
        <TabsContent value="settings" className="space-y-6">
          <OrgPrizeDistributionEditor tournamentId={tournament.id} initialDistribution={tournament.prize_distribution} />

          {canDelete && (
            <div className="glass-card p-6 border border-red-900/40 bg-red-950/10 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold uppercase tracking-wider text-red-400">
                    Danger Zone
                  </h3>
                  <p className="text-xs text-zinc-400 font-sans mt-1">
                    Delete this tournament and refund 1 tournament pass back to your organization credit wallet.
                  </p>
                </div>
                <OrgDeleteTournamentModal
                  tournamentId={tournament.id}
                  tournamentName={tournament.name}
                  orgSlug={orgSlug}
                  verifiedCount={verifiedTeams.length}
                  triggerVariant="danger-btn"
                />
              </div>
            </div>
          )}
        </TabsContent>

        {/* TEAMS TAB */}
        <TabsContent value="teams">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <p className="text-xs text-zinc-400 font-sans">
              Manage registered teams, verify screenshots, and assign room slots for {adminCtx.org.name}.
            </p>
            {verifiedTeams.length > 0 && (
              <RealignSlotsAction tournamentId={tournament.id} />
            )}
          </div>
          <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
                  <tr>
                    <th className="px-6 py-4">Team</th>
                    <th className="px-6 py-4">Captain</th>
                    <th className="px-6 py-4 text-center">Slot</th>
                    <th className="px-6 py-4 text-center">WhatsApp</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Screenshot</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
                  {teams && teams.length > 0 ? (
                    teams.map((team) => (
                      <tr key={team.id} className={`hover:bg-zinc-900/40 transition-colors group ${team.is_disqualified ? 'bg-red-950/10' : ''}`}>
                        <td className="px-6 py-4 align-top">
                          <div className="flex items-center gap-2">
                            <p className={`font-bold ${team.is_disqualified ? 'line-through text-zinc-400' : 'text-white'} mb-1`}>{team.team_name}</p>
                            {team.is_disqualified && (
                              <span className="inline-flex px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-red-500/20 text-red-400 border border-red-500/30 rounded" title={team.disqualification_reason || "Disqualified"}>
                                DQ
                              </span>
                            )}
                          </div>
                          {team.is_disqualified && team.disqualification_reason && (
                            <p className="text-[11px] text-red-400 font-sans italic mb-1">
                              Reason: {team.disqualification_reason}
                            </p>
                          )}
                          <div className="text-xs text-zinc-500 font-sans space-y-1 mt-2 border-l-2 border-zinc-800 pl-2">
                            <p className="text-brand font-bold uppercase tracking-wider mb-1">Roster:</p>
                            {players?.filter(p => p.tournament_team_id === team.id).map(p => (
                              <div key={p.id} className="flex items-center">
                                <span className={p.is_disqualified ? 'line-through text-red-400 font-bold' : ''}>
                                  • {p.player_name} {p.is_substitute ? <span className="text-[10px] text-zinc-500 bg-zinc-800 px-1 rounded uppercase tracking-widest ml-1">Sub</span> : null}
                                </span>
                                <PlayerDQAction
                                  tournamentId={tournament.id}
                                  playerId={p.id}
                                  playerName={p.player_name}
                                  isDisqualified={!!p.is_disqualified}
                                />
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top text-zinc-300">{team.captain_name}</td>
                        <td className="px-6 py-4 align-top text-center">
                          {team.room_slot ? (
                            <span className="font-mono font-bold text-white bg-zinc-800 px-2 py-1 rounded">
                              #{team.room_slot}
                            </span>
                          ) : (
                            <span className="text-zinc-600 text-xs font-mono">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 align-top text-center font-mono text-zinc-400">
                          {team.whatsapp ? (
                            <a href={`https://wa.me/${team.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="hover:text-green-400 underline">
                              {team.whatsapp}
                            </a>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-6 py-4 align-top text-center">
                          <span className={`inline-flex px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded ${
                            team.payment_status === 'verified' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 
                            team.payment_status === 'rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                            'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                          }`}>
                            {team.payment_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 align-top text-center">
                          {team.payment_screenshot_url ? (
                            <a href={team.payment_screenshot_url} target="_blank" rel="noreferrer" className="text-xs text-brand hover:underline font-mono">
                              View Screenshot
                            </a>
                          ) : (
                            <span className="text-zinc-600 text-xs font-mono">None</span>
                          )}
                        </td>
                        <td className="px-6 py-4 align-top text-right space-y-2">
                          <VerifyPaymentAction
                            teamId={team.id}
                          />
                          <div className="pt-2 border-t border-zinc-900 flex justify-end">
                            <OrgTeamDQAction
                              tournamentId={tournament.id}
                              teamId={team.id}
                              teamName={team.team_name}
                              isDisqualified={!!team.is_disqualified}
                              disqualificationReason={team.disqualification_reason}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-zinc-500 font-sans">
                        No registered teams found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* MATCHES TAB */}
        <TabsContent value="matches" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <OrgCreateMatchForm 
                tournamentId={tournament.id} 
                game={tournament.game}
                isMultipleDays={!!tournament.is_multiple_days} 
              />
            </div>

            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Scheduled Matches</h3>
              {sortedMatches.length === 0 ? (
                <div className="glass-card p-8 text-center border border-zinc-800 rounded-xl">
                  <p className="text-zinc-500 text-sm font-sans">No matches scheduled yet.</p>
                </div>
              ) : (
                sortedMatches.map((m) => (
                  <div key={m.id} className="glass-card p-5 border border-zinc-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-brand tracking-widest block">
                          {m.round_name} · Map: {m.map_name || 'TBA'} {m.match_day ? `· Day ${m.match_day}` : ''}
                        </span>
                        <span className="text-xs text-zinc-400 font-mono">
                          {m.scheduled_time ? formatDateTime(m.scheduled_time) : 'Time TBA'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link href={`/o/${orgSlug}/admin/matches/${m.id}/score`}>
                          <Button size="sm" className="bg-brand hover:bg-brand-hover text-white uppercase text-xs font-bold font-mono">
                            Scores / Scoreboard
                          </Button>
                        </Link>
                        <OrgDeleteMatchAction tournamentId={tournament.id} matchId={m.id} />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-zinc-900 grid grid-cols-2 gap-4 text-xs font-mono text-zinc-400">
                      <div>Room ID: <span className="text-white font-bold">{m.room_id || 'TBA'}</span></div>
                      <div>Room Pass: <span className="text-white font-bold">{m.room_pass || 'TBA'}</span></div>
                    </div>

                    <OrgUpdateMatchTimeForm 
                      matchId={m.id} 
                      tournamentId={tournament.id} 
                      isMultipleDays={!!tournament.is_multiple_days}
                      defaultMatchDay={m.match_day || 1}
                      defaultScheduledTime={m.scheduled_time || ""}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {hasOverlayFeature && (
          <TabsContent value="overlays" className="space-y-6">
            <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4">
              <h3 className="text-lg font-bold uppercase tracking-widest text-white flex items-center gap-2">
                <Tv className="h-5 w-5 text-brand" /> {adminCtx.org.name} OBS Stream Overlays
              </h3>
              <p className="text-xs text-zinc-400 font-sans">
                Copy these links into your OBS Browser Source settings (1920x1080) for real-time tournament graphics with your custom organization branding:
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg flex items-center justify-between gap-4">
                  <div>
                    <span className="block text-xs font-bold uppercase text-white tracking-widest">Live Broadcast Overlay</span>
                    <span className="block text-[10px] text-zinc-500 font-mono mt-0.5">/o/{orgSlug}/overlay/{tournament.slug}</span>
                  </div>
                  <Link href={`/o/${orgSlug}/overlay/${tournament.slug}`} target="_blank">
                    <Button size="sm" variant="outline" className="text-xs font-mono border-zinc-800 text-zinc-300 hover:text-white gap-1">
                      Open Overlay <ExternalLink className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
