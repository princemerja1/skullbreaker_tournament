import { createClient, createServiceClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";
import { ArrowLeft, Check, X, Plus, Calendar, Trophy, Users, ShieldAlert, Trash2 } from "lucide-react";
import Link from "next/link";
import { updateTournamentStatus, generateTournamentMatch, verifyPayment, deleteMatch, updateMatchTime, realignTournamentSlots } from "@/app/actions/v2-admin";
import { PrizeDistributionEditor } from "./prize-editor";
import { MessageGenerator } from "./message-generator";
import { TournamentStatusSelector } from "./status-selector";
import { TeamDQAction } from "@/components/admin/team-dq-action";
import { PlayerDQAction } from "@/components/admin/player-dq-action";

export const dynamic = "force-dynamic";

export default async function TournamentDashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  const supabase = createServiceClient();

  // Fetch Tournament
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, name, game, status, max_teams, prize_pool, start_date, description, prize_distribution, is_multiple_days")
    .eq("id", id)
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

  // Sort matches by day and then by scheduled_time (nulls last)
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

  return (
    <div className="p-6 md:p-10">
      <div className="mb-8">
        <Link href="/admin/tournaments" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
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
          
          <div className="flex flex-col md:flex-row items-center gap-4">
            <Link href={`/admin/tournaments/${tournament.id}/edit`}>
              <Button variant="outline" size="sm" className="border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 font-bold uppercase tracking-wider text-xs">
                Edit Details
              </Button>
            </Link>
            <TournamentStatusSelector 
              tournamentId={tournament.id} 
              currentStatus={tournament.status} 
              tournamentName={tournament.name}
              game={tournament.game}
            />
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="bg-zinc-900/50 border border-zinc-800 mb-8 p-1">
          <TabsTrigger value="overview" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Overview</TabsTrigger>
          <TabsTrigger value="teams" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">
            Teams ({teams?.length || 0})
            {pendingTeams.length > 0 && <span className="ml-2 bg-red-500 text-white px-1.5 py-0.5 rounded text-[10px]">{pendingTeams.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="matches" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Matches</TabsTrigger>
          <TabsTrigger value="messages" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Messages</TabsTrigger>
          <TabsTrigger value="settings" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase text-xs font-bold tracking-widest">Settings</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center">
              <Users className="h-8 w-8 text-brand mb-2" />
              <p className="text-3xl font-bold text-white">{verifiedTeams.length} / {tournament.max_teams}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Verified Teams</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center">
              <Trophy className="h-8 w-8 text-yellow-500 mb-2" />
              <p className="text-3xl font-bold text-white">{tournament.prize_pool || "TBA"}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Prize Pool</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center">
              <Calendar className="h-8 w-8 text-blue-500 mb-2" />
              <p className="text-lg font-bold text-white">{tournament.start_date ? formatDateTime(tournament.start_date) : "TBA"}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Start Date</p>
            </div>
            <div className="glass-card p-6 border border-zinc-800 flex flex-col justify-center items-center text-center">
              <ShieldAlert className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-3xl font-bold text-white">{pendingTeams.length}</p>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold mt-1">Pending Action</p>
            </div>
          </div>
          <div className="glass-card p-6 border border-zinc-800">
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-4">Description</h3>
            <p className="text-zinc-300 font-sans whitespace-pre-wrap">{tournament.description || "No description provided."}</p>
          </div>
        </TabsContent>

        {/* SETTINGS TAB */}
        <TabsContent value="settings" className="space-y-6">
          <PrizeDistributionEditor tournamentId={tournament.id} initialDistribution={tournament.prize_distribution} />
        </TabsContent>

        {/* TEAMS TAB */}
        <TabsContent value="teams">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <p className="text-xs text-zinc-400 font-sans">
              Manage registrations, view screenshots, and assign or align room slots.
            </p>
            {verifiedTeams.length > 0 && (
              <form action={realignTournamentSlots}>
                <input type="hidden" name="tournamentId" value={tournament.id} />
                <Button type="submit" variant="outline" size="sm" className="border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 font-bold uppercase tracking-wider text-xs">
                  Re-align Slots
                </Button>
              </form>
            )}
          </div>
          <div className="glass-card border border-zinc-800 overflow-hidden">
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
                        <td className="px-6 py-4 text-zinc-300 align-top">{team.captain_name}</td>
                        <td className="px-6 py-4 text-center align-top font-bold text-brand">{team.room_slot ? `Slot ${team.room_slot}` : '-'}</td>
                        <td className="px-6 py-4 text-center text-zinc-300 font-mono text-xs align-top">{team.whatsapp}</td>
                        <td className="px-6 py-4 text-center align-top">
                          <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${
                            team.is_disqualified ? 'bg-red-950/40 text-red-400 border-red-800/40' :
                            team.payment_status === 'verified' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                            team.payment_status === 'rejected' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                            'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                          }`}>
                            {team.is_disqualified ? 'DISQUALIFIED' : team.payment_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {team.payment_screenshot_url ? (
                            <a href={team.payment_screenshot_url} target="_blank" rel="noreferrer" className="text-brand hover:underline font-bold text-xs">View</a>
                          ) : (
                            <span className="text-zinc-600 text-xs">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right align-top">
                          <div className="flex justify-end items-center gap-2">
                            {team.payment_status === 'pending' && !team.is_disqualified && (
                              <>
                                <form action={verifyPayment}>
                                  <input type="hidden" name="teamId" value={team.id} />
                                  <input type="hidden" name="action" value="approve" />
                                  <Button type="submit" size="sm" className="h-8 px-2 bg-green-600 hover:bg-green-500 text-white"><Check className="h-4 w-4"/></Button>
                                </form>
                                <form action={verifyPayment}>
                                  <input type="hidden" name="teamId" value={team.id} />
                                  <input type="hidden" name="action" value="reject" />
                                  <Button type="submit" size="sm" className="h-8 px-2 bg-zinc-800 hover:bg-red-600 text-white"><X className="h-4 w-4"/></Button>
                                </form>
                              </>
                            )}

                            {/* Disqualify / Reinstate Button */}
                            <TeamDQAction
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
                      <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-sans">
                        No teams have registered for this tournament yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* MATCHES TAB */}
        <TabsContent value="matches">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <form action={generateTournamentMatch} className="glass-card p-6 border border-zinc-800 sticky top-24 space-y-4">
                <h3 className="font-bold uppercase text-white tracking-widest border-b border-zinc-800 pb-2 mb-4">Create Round / Match</h3>
                <input type="hidden" name="tournament_id" value={tournament.id} />
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Round Name</label>
                  <Input name="round_name" placeholder="e.g. Semi-Finals, Match 1" required />
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Map Name</label>
                  {tournament.game?.toLowerCase() === "bgmi" ? (
                    <select 
                      name="map_name" 
                      required 
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-brand font-sans"
                    >
                      <option value="Erangel">Erangel</option>
                      <option value="Miramar">Miramar</option>
                      <option value="Sanhok">Sanhok</option>
                      <option value="Vikendi">Vikendi</option>
                      <option value="Karakin">Karakin</option>
                      <option value="Rondo">Rondo</option>
                      <option value="Nusa">Nusa</option>
                    </select>
                  ) : tournament.game?.toLowerCase() === "free fire" ? (
                    <select 
                      name="map_name" 
                      required 
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-brand font-sans"
                    >
                      <option value="Bermuda">Bermuda</option>
                      <option value="Purgatory">Purgatory</option>
                      <option value="Kalahari">Kalahari</option>
                      <option value="Alpine">Alpine</option>
                      <option value="NexTerra">NexTerra</option>
                      <option value="Solara">Solara</option>
                    </select>
                  ) : (
                    <Input name="map_name" placeholder="e.g. Erangel, Ascent" required />
                  )}
                </div>

                {tournament.is_multiple_days && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Day</label>
                    <Input type="number" name="match_day" min="1" defaultValue="1" placeholder="e.g. 1" required />
                  </div>
                )}
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Scheduled Time</label>
                  <Input type="datetime-local" name="scheduled_time" />
                </div>
                
                <Button type="submit" className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider mt-2">
                  <Plus className="h-4 w-4 mr-2" /> Create Match
                </Button>
              </form>
            </div>
            
            <div className="lg:col-span-2 space-y-4">
              {sortedMatches && sortedMatches.length > 0 ? (
                sortedMatches.map((match) => (
                  <div key={match.id} className="glass-card p-5 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <h4 className="text-xl font-bold uppercase text-white tracking-wider">{match.round_name}</h4>
                      <p className="text-xs font-mono text-zinc-400 mt-1 mb-3">
                        {tournament.is_multiple_days && <span className="text-brand font-bold mr-1">Day {match.match_day} •</span>}
                        Map: <span className="text-brand font-bold">{match.map_name}</span> • Status: {match.status}
                      </p>
                      
                      <form action={updateMatchTime} className="flex items-center gap-2 max-w-sm">
                        <input type="hidden" name="match_id" value={match.id} />
                        <input type="hidden" name="tournament_id" value={id} />
                        {tournament.is_multiple_days && (
                          <Input 
                            type="number" 
                            name="match_day" 
                            defaultValue={match.match_day || 1}
                            className="h-8 text-xs w-16 bg-zinc-950 border-zinc-800 focus:border-brand"
                            required
                            min="1"
                          />
                        )}
                        <Input 
                          type="datetime-local" 
                          name="scheduled_time" 
                          defaultValue={match.scheduled_time ? new Date(match.scheduled_time).toISOString().slice(0, 16) : ""}
                          className="h-8 text-xs w-auto bg-zinc-950 border-zinc-800 focus:border-brand" 
                        />
                        <Button type="submit" size="sm" className="h-8 bg-zinc-800 hover:bg-zinc-700 text-white text-xs px-2">Update</Button>
                      </form>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/admin/matches/${match.id}/room`}>
                        <Button variant="outline" size="sm" className="border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 uppercase text-xs font-bold">Room Info</Button>
                      </Link>
                      <Link href={`/admin/matches/${match.id}/score`}>
                        <Button size="sm" className="bg-brand hover:bg-brand-hover text-white uppercase text-xs font-bold">Scores</Button>
                      </Link>
                      <form action={deleteMatch}>
                        <input type="hidden" name="match_id" value={match.id} />
                        <input type="hidden" name="tournament_id" value={id} />
                        <Button type="submit" size="sm" variant="destructive" className="bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white border border-red-600/30">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </form>
                    </div>
                  </div>
                ))
              ) : (
                <div className="glass-card py-24 text-center border border-zinc-800">
                  <Trophy className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
                  <h3 className="text-xl font-bold uppercase text-white tracking-widest mb-2">No Matches Scheduled</h3>
                  <p className="text-sm font-sans text-zinc-500">Use the form to generate the first round.</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* MESSAGES TAB */}
        <TabsContent value="messages">
          <MessageGenerator 
            tournamentId={tournament.id} 
            matches={sortedMatches || []} 
            teams={verifiedTeams || []} 
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
