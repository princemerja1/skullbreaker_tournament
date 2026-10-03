"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import {
  getUserProfiles,
  getUserMatchHistory,
  getUserQualifierJourney,
  getTeamGroupCredentials,
} from "@/app/actions/profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Trophy, Clock, Target, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime, extractWhatsAppLink } from "@/lib/utils";
import { GoogleLogin } from "@/components/auth/google-login";
import { EditRosterDialog } from "@/components/teams/edit-roster-dialog";
import { TournamentJourneyTracker } from "@/components/profile/tournament-journey-tracker";
import { QualificationStatusCallout } from "@/components/profile/qualification-status-callout";
import { CredentialsHUD } from "@/components/profile/credentials-hud";
import { StageMatchHistory } from "@/components/profile/stage-match-history";
import { RosterLockBadge } from "@/components/profile/roster-lock-badge";
import { QualifierJourney, MatchCredential } from "@/types/qualifier";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [matchHistory, setMatchHistory] = useState<any[]>([]);
  const [editingTeam, setEditingTeam] = useState<any | null>(null);
  const [journeys, setJourneys] = useState<Record<string, QualifierJourney | null>>({});
  const [credentials, setCredentials] = useState<Record<string, MatchCredential[]>>({});
  const supabase = createBrowserClient();

  useEffect(() => {
    let active = true;

    async function initialize() {
      const params = new URLSearchParams(window.location.search);
      const mockUserId = params.get("mock_user_id");

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      const isLocal = typeof window !== "undefined" && 
        (window.location.hostname === "localhost" || 
         window.location.hostname === "127.0.0.1" || 
         window.location.hostname.startsWith("192.168."));

      // Allow mock login bypass in local development
      if (mockUserId && (process.env.NODE_ENV === "development" || isLocal)) {
        setSession({ user: { id: mockUserId, email: "developer-mock@skullbreaker.com" } });
        fetchTeams(mockUserId, "developer-mock@skullbreaker.com");
        return;
      }

      if (!session) {
        setLoading(false);
        setSession(null);
        return;
      }

      setSession(session);
      fetchTeams(session.user.id, session.user.email);
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      const params = new URLSearchParams(window.location.search);
      const mockUserId = params.get("mock_user_id");
      const isLocal = typeof window !== "undefined" && 
        (window.location.hostname === "localhost" || 
         window.location.hostname === "127.0.0.1" || 
         window.location.hostname.startsWith("192.168."));

      if (mockUserId && (process.env.NODE_ENV === "development" || isLocal)) {
        return; // Ignore real session changes while mocking
      }

      if (!session) {
        setLoading(false);
        setSession(null);
        return;
      }
      setSession(session);
      fetchTeams(session.user.id, session.user.email);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase.auth, router]);

  async function fetchTeams(userId: string, userEmail?: string) {
    try {
      const data = await getUserProfiles(userId, userEmail);
      setTeams(data || []);

      if (data && data.length > 0) {
        const teamIds = data.map((t: any) => t.id);
        const history = await getUserMatchHistory(teamIds);
        setMatchHistory(history || []);

        // Load Qualifier Journeys for multi-stage teams
        const journeysMap: Record<string, QualifierJourney | null> = {};
        const credsMap: Record<string, MatchCredential[]> = {};

        for (const team of data) {
          if (team.tournaments?.is_multi_stage) {
            try {
              const journey = await getUserQualifierJourney(team.id);
              journeysMap[team.id] = journey;

              // Check if user is captain to fetch credentials
              const isOwnerByUserId = team.user_id && team.user_id === userId;
              const isOwnerByEmail =
                userEmail &&
                team.captain_name &&
                team.captain_name.toLowerCase() === userEmail.toLowerCase();
              const isCaptain = Boolean(isOwnerByUserId || isOwnerByEmail);

              if (isCaptain && journey && journey.stages.length > 0) {
                const currentStage = journey.stages[journey.current_stage_index];
                if (currentStage?.group_id) {
                  const creds = await getTeamGroupCredentials(team.id, currentStage.group_id);
                  if (creds && creds.length > 0) {
                    credsMap[team.id] = creds;
                  }
                }
              }
            } catch (journeyErr) {
              console.error(`Error loading qualifier journey for team ${team.id}:`, journeyErr);
            }
          }
        }

        setJourneys(journeysMap);
        setCredentials(credsMap);
      }
    } catch (err) {
      console.error("Error fetching team profiles:", err);
    } finally {
      setLoading(false);
    }
  }

  const [selectedGame, setSelectedGame] = useState("All Games");

  const uniqueGames = useMemo(() => {
    const games = new Set<string>();
    teams.forEach(t => {
      const g = t.tournaments?.game;
      if (g) games.add(g);
    });
    return ["All Games", ...Array.from(games)];
  }, [teams]);

  const filteredHistory = useMemo(() => {
    if (selectedGame === "All Games") return matchHistory;
    return matchHistory.filter(m => m.tournament_matches?.tournaments?.game === selectedGame);
  }, [matchHistory, selectedGame]);

  // Calculate Lifetime Stats from filtered history
  const stats = useMemo(() => {
    const totalMatches = filteredHistory.length;
    const totalKills = filteredHistory.reduce((sum, m) => sum + (m.kills || 0), 0);
    const totalPoints = filteredHistory.reduce((sum, m) => sum + (m.points || 0), 0);
    const wins = filteredHistory.filter(m => m.placement === 1).length;
    const placementsSum = filteredHistory.reduce((sum, m) => sum + (m.placement || 0), 0);
    
    const avgKills = totalMatches > 0 ? (totalKills / totalMatches).toFixed(1) : "0.0";
    const avgPoints = totalMatches > 0 ? (totalPoints / totalMatches).toFixed(1) : "0.0";
    const winRate = totalMatches > 0 ? ((wins / totalMatches) * 100).toFixed(0) : "0";
    const avgPlacement = totalMatches > 0 ? (placementsSum / totalMatches).toFixed(1) : "0.0";

    return {
      totalMatches,
      totalKills,
      totalPoints,
      wins,
      avgKills,
      avgPoints,
      winRate,
      avgPlacement
    };
  }, [filteredHistory]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-zinc-500">
        <Loader2 className="mb-4 h-8 w-8 animate-spin" />
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md text-center space-y-6 py-16 sm:py-24 pt-24 sm:pt-40 px-3 sm:px-4">
        <div className="glass-card p-5 sm:p-8 border border-zinc-800 bg-zinc-900/50 rounded-xl shadow-2xl">
          <h2 className="text-xl sm:text-2xl font-bold text-white font-orbitron tracking-wider mb-2">Authentication Required</h2>
          <p className="text-zinc-400 font-sans mb-6 text-xs sm:text-sm leading-relaxed">
            You must sign in with Google to view and manage your profile, registered teams, and tournament career stats.
          </p>
          <div className="pt-2">
            <GoogleLogin />
          </div>
        </div>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:py-20 text-center pt-24 sm:pt-32">
        <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-wider text-white mb-2">My <span className="text-brand">Profile</span></h1>
        <p className="mt-3 text-zinc-400 font-sans text-xs sm:text-sm">You haven't registered for any tournaments yet.</p>
        <Button onClick={() => router.push("/tournaments")} className="mt-5 bg-brand text-white font-bold uppercase tracking-wider text-xs sm:text-sm py-2.5">
          Browse Tournaments
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-8 sm:py-12 pt-20 sm:pt-32 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-10 gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white">My <span className="text-brand">Profile</span></h1>
          <p className="text-zinc-400 font-sans text-xs sm:text-sm mt-1 sm:mt-2">Manage your tournament registrations</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold uppercase"
          onClick={() => supabase.auth.signOut()}
        >
          Sign Out
        </Button>
      </div>

      {/* Game Selector Pills */}
      {uniqueGames.length > 2 && (
        <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4 sm:mb-6">
          {uniqueGames.map(game => (
            <button
              key={game}
              onClick={() => setSelectedGame(game)}
              className={`px-3 sm:px-4 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all border ${
                selectedGame === game 
                  ? "bg-brand text-white border-brand shadow-[0_0_10px_rgba(255,70,85,0.3)]" 
                  : "bg-zinc-900/50 text-zinc-400 border-zinc-800 hover:text-white"
              }`}
            >
              {game}
            </button>
          ))}
        </div>
      )}

      {/* Career Stats Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 mb-6 sm:mb-10">
        <div className="glass-card p-3.5 sm:p-5 border border-zinc-800 bg-zinc-950/20 rounded-xl relative overflow-hidden">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-zinc-800">
            <Trophy className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
          <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-widest block mb-0.5 sm:mb-1 truncate">
            {selectedGame.toUpperCase() === "BGMI" || selectedGame.toUpperCase() === "PUBG" || selectedGame.toUpperCase() === "FREE FIRE" 
              ? "Dinners" 
              : "Wins"}
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tracking-tight">{stats.wins}</span>
          <span className="text-[9px] sm:text-[10px] text-zinc-400 block mt-1 sm:mt-2 font-mono">{stats.winRate}% Win Rate</span>
        </div>

        <div className="glass-card p-3.5 sm:p-5 border border-zinc-800 bg-zinc-950/20 rounded-xl relative overflow-hidden">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-zinc-800">
            <Target className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
          <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-widest block mb-0.5 sm:mb-1 truncate">
            {selectedGame === "All Games" ? "Avg Place" : "Total Kills"}
          </span>
          <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tracking-tight">
            {selectedGame === "All Games" ? `#${stats.avgPlacement}` : stats.totalKills}
          </span>
          <span className="text-[9px] sm:text-[10px] text-zinc-400 block mt-1 sm:mt-2 font-mono truncate">
            {selectedGame === "All Games" ? "Lower is better" : `${stats.avgKills} Kills/Match`}
          </span>
        </div>

        <div className="glass-card p-3.5 sm:p-5 border border-zinc-800 bg-zinc-950/20 rounded-xl relative overflow-hidden">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-zinc-800">
            <Clock className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
          <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-widest block mb-0.5 sm:mb-1 truncate">Matches</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tracking-tight">{stats.totalMatches}</span>
          <span className="text-[9px] sm:text-[10px] text-zinc-400 block mt-1 sm:mt-2 font-mono truncate">
            {selectedGame === "All Games" ? "All games" : `In ${selectedGame}`}
          </span>
        </div>

        <div className="glass-card p-3.5 sm:p-5 border border-zinc-800 bg-zinc-950/20 rounded-xl relative overflow-hidden">
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-zinc-800">
            <span className="text-xl sm:text-2xl font-bold font-teko text-brand">SB</span>
          </div>
          <span className="text-[10px] sm:text-xs text-zinc-500 font-bold uppercase tracking-widest block mb-0.5 sm:mb-1 truncate">Points</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-brand font-mono tracking-tight">{stats.totalPoints}</span>
          <span className="text-[9px] sm:text-[10px] text-zinc-400 block mt-1 sm:mt-2 font-mono truncate">{stats.avgPoints} Pts/Match</span>
        </div>
      </div>

      <Tabs defaultValue="teams" className="space-y-6 sm:space-y-8">
        <TabsList className="bg-zinc-900 border border-zinc-800 w-full grid grid-cols-2">
          <TabsTrigger value="teams" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-[11px] sm:text-xs font-bold py-2">My Teams</TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-[11px] sm:text-xs font-bold py-2">Match History</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="space-y-6 sm:space-y-8">
          {teams.map((team) => {
            const isQualifier = Boolean(team.tournaments?.is_multi_stage);
            const journey = journeys[team.id];
            const currentStage = journey?.stages[journey.current_stage_index];
            const isOwnerByUserId = team.user_id && team.user_id === session?.user?.id;
            const isOwnerByEmail =
              session?.user?.email &&
              team.captain_name &&
              team.captain_name.toLowerCase() === session.user.email.toLowerCase();
            const isCaptain = Boolean(isOwnerByUserId || isOwnerByEmail);
            const teamCreds = credentials[team.id] || [];

            return (
              <div key={team.id} className="glass-card border border-zinc-800/80 p-4 sm:p-6 md:p-10 rounded-2xl bg-zinc-950/40 relative overflow-hidden transition-all hover:border-zinc-700/80 shadow-2xl">
                {/* Qualification Status Callout (Qualifier Only) */}
                {isQualifier && journey && (
                  <QualificationStatusCallout journey={journey} />
                )}

                <div className="flex flex-col md:flex-row gap-6 md:gap-10">
                  
                  {/* Left Side: Team Information & Journey */}
                  <div className="w-full md:w-2/5 flex flex-col justify-between">
                    <div className="mb-6 sm:mb-8">
                      <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-brand/10 border border-brand/30 rounded-full text-[10px] sm:text-xs text-brand font-bold uppercase tracking-wider inline-block mb-2 sm:mb-3">
                        {team.tournaments?.game}
                      </span>
                      <p className="text-zinc-400 font-bold text-xs sm:text-sm uppercase tracking-wide mb-1 leading-snug">
                        {team.tournaments?.name}
                      </p>
                      <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white uppercase tracking-wide leading-none my-1.5 sm:my-2">
                        {team.team_name}
                      </h2>
                      <p className="font-mono text-zinc-500 text-[11px] sm:text-xs tracking-widest mt-1">REG ID: {team.registration_id}</p>
                    </div>
                    
                    <div className="space-y-2.5 sm:space-y-3.5">
                      {isQualifier && journey ? (
                        <TournamentJourneyTracker journey={journey} teamName={team.team_name} />
                      ) : (
                        <>
                          <div className="flex items-center justify-between p-3 sm:p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/80 shadow-inner">
                            <span className="text-[11px] sm:text-xs text-zinc-400 font-bold uppercase tracking-widest">Status</span>
                            <span className={`text-xs sm:text-sm font-extrabold uppercase tracking-widest ${
                              team.payment_status === 'verified' ? 'text-green-400 drop-shadow-[0_0_8px_rgba(34,197,94,0.2)]' : 'text-yellow-500'
                            }`}>
                              {team.payment_status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-3 sm:p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/80 shadow-inner">
                            <span className="text-[11px] sm:text-xs text-zinc-400 font-bold uppercase tracking-widest">Format</span>
                            <span className="text-xs sm:text-sm text-white font-bold uppercase tracking-wider">{team.tournaments?.format}</span>
                          </div>
                          {team.room_slot ? (
                            <div className="flex items-center justify-between p-3 sm:p-4 bg-brand/10 rounded-xl border border-brand/20 shadow-inner">
                              <span className="text-[11px] sm:text-xs text-brand font-bold uppercase tracking-widest">Assigned Slot</span>
                              <span className="text-sm sm:text-base text-white font-black uppercase tracking-wider">Slot {team.room_slot}</span>
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right Side: Player Roster & Actions */}
                  <div className="w-full md:w-3/5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-3 sm:mb-4">
                        <div className="flex items-center gap-2">
                          <h3 className="text-[11px] sm:text-xs font-bold uppercase text-zinc-500 tracking-widest">Squad Roster</h3>
                          {isQualifier && (
                            <RosterLockBadge stageStatus={currentStage?.stage_status} isMultiStage={true} />
                          )}
                        </div>
                        {isCaptain && team.tournaments?.status !== 'completed' && (!isQualifier || currentStage?.stage_status !== 'ongoing') && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingTeam(team)}
                            className="border-zinc-800 text-zinc-300 hover:text-white text-[11px] font-bold uppercase h-7 px-2.5 flex items-center gap-1.5 hover:bg-zinc-900"
                          >
                            <Edit className="h-3 w-3 text-brand" /> Edit Roster
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
                        {team.tournament_players?.map((player: any, idx: number) => (
                          <div key={idx} className="bg-zinc-900/20 border border-zinc-800/60 p-3 sm:p-4 rounded-xl hover:border-zinc-700/60 transition-colors">
                            <p className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">
                              {player.is_substitute ? "Substitute" : `Player ${idx + 1}`}
                            </p>
                            <p className="text-white font-extrabold text-sm sm:text-base tracking-wide truncate">{player.player_name}</p>
                          </div>
                        ))}
                      </div>

                      {/* Captain's Match Credentials HUD */}
                      {isCaptain && teamCreds.length > 0 && (
                        <CredentialsHUD
                          credentials={teamCreds}
                          groupName={currentStage?.group_name || "Match Lobby"}
                          isCaptain={isCaptain}
                        />
                      )}
                    </div>

                    {/* Quick Access Buttons */}
                    <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3.5 pt-4 sm:pt-6 border-t border-zinc-900/80">
                      <Button 
                        variant="outline" 
                        size="default" 
                        onClick={() => router.push(`/tournaments/${team.tournaments?.slug}`)}
                        className="w-full sm:w-auto border-zinc-800 text-zinc-300 hover:text-white text-xs uppercase font-extrabold tracking-wider px-4 py-2.5 h-10 hover:bg-zinc-900"
                      >
                        Tournament Details
                      </Button>
                      {(team.tournaments?.status === 'ongoing' || team.tournaments?.status === 'completed') && (
                        <Button 
                          variant="outline" 
                          size="default" 
                          onClick={() => router.push(`/tournaments/${team.tournaments?.slug}/leaderboard`)}
                          className="w-full sm:w-auto border-zinc-800 text-zinc-300 hover:text-white text-xs uppercase font-extrabold tracking-wider px-4 py-2.5 h-10 hover:bg-zinc-900 flex items-center justify-center gap-2"
                        >
                          <Trophy className="h-4 w-4 text-yellow-500" /> Leaderboard
                        </Button>
                      )}
                      {team.payment_status === 'verified' && extractWhatsAppLink(currentStage?.whatsapp_group_link || team.tournaments?.whatsapp_group_link) && (
                        <a 
                          href={extractWhatsAppLink(currentStage?.whatsapp_group_link || team.tournaments.whatsapp_group_link)!} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto inline-flex items-center justify-center rounded-md text-xs font-extrabold uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-emerald-800/40 bg-emerald-950/20 text-emerald-400 hover:bg-emerald-900/30 hover:text-emerald-300 h-10 px-4 gap-2 shadow-sm"
                        >
                          Join WhatsApp Group
                        </a>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="history" className="space-y-4 sm:space-y-6">
          <StageMatchHistory matchHistory={matchHistory} />
        </TabsContent>
      </Tabs>

      {editingTeam && session?.user && (
        <EditRosterDialog
          teamId={editingTeam.id}
          teamName={editingTeam.team_name}
          tournamentName={editingTeam.tournaments?.name}
          userId={session.user.id}
          userEmail={session.user.email}
          players={editingTeam.tournament_players || []}
          isOpen={!!editingTeam}
          onClose={() => setEditingTeam(null)}
          onSuccess={() => {
            if (session?.user?.id) {
              fetchTeams(session.user.id, session.user.email);
            }
          }}
        />
      )}
    </div>
  );
}
