"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { getUserProfiles, getUserMatchHistory } from "@/app/actions/profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Trophy, Clock, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/utils";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);
  const [teams, setTeams] = useState<any[]>([]);
  const [matchHistory, setMatchHistory] = useState<any[]>([]);
  const supabase = createBrowserClient();

  useEffect(() => {
    let active = true;

    async function initialize() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;
      if (!session) {
        setLoading(false);
        router.replace("/tournaments");
        return;
      }

      setSession(session);
      fetchTeams(session.user.id);
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        setLoading(false);
        router.replace("/tournaments");
        return;
      }
      setSession(session);
      fetchTeams(session.user.id);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase.auth, router]);

  async function fetchTeams(userId: string) {
    try {
      const data = await getUserProfiles(userId);
      setTeams(data || []);
      
      if (data && data.length > 0) {
        const teamIds = data.map((t: any) => t.id);
        const history = await getUserMatchHistory(teamIds);
        setMatchHistory(history || []);
      }
    } catch (err) {
      console.error("Error fetching team profiles:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-zinc-500">
        <Loader2 className="mb-4 h-8 w-8 animate-spin" />
        <p>Loading profile...</p>
      </div>
    );
  }

  if (teams.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center pt-32">
        <h1 className="text-3xl font-bold uppercase tracking-wider text-white mb-2">My <span className="text-brand">Profile</span></h1>
        <p className="mt-4 text-zinc-400 font-sans">You haven't registered for any tournaments yet.</p>
        <Button onClick={() => router.push("/tournaments")} className="mt-6 bg-brand text-white font-bold uppercase tracking-wider">
          Browse Tournaments
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 pt-32 animate-fade-in-up">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-4xl font-bold uppercase tracking-wider text-white">My <span className="text-brand">Profile</span></h1>
          <p className="text-zinc-400 font-sans mt-2">Manage your tournament registrations</p>
        </div>
        <Button
          variant="outline"
          className="border-zinc-800 text-zinc-300 hover:text-white"
          onClick={() => supabase.auth.signOut()}
        >
          Sign Out
        </Button>
      </div>

      <Tabs defaultValue="teams" className="space-y-8">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="teams" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold">My Teams</TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-brand data-[state=active]:text-white uppercase tracking-widest text-xs font-bold">Match History</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="space-y-8">
          {teams.map((team) => (
            <div key={team.id} className="glass-card border border-zinc-800 p-6 md:p-8">
              <div className="flex flex-col md:flex-row gap-8">
                
                <div className="w-full md:w-1/3">
                  <div className="mb-6">
                    <p className="text-xs text-brand font-bold uppercase tracking-widest mb-1">{team.tournaments?.name}</p>
                    <h2 className="text-2xl font-bold text-white uppercase tracking-wider">{team.team_name}</h2>
                    <p className="font-mono text-zinc-500 text-sm mt-1">{team.registration_id}</p>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-zinc-900/50 rounded border border-zinc-800">
                      <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Status</span>
                      <span className={`text-xs font-bold uppercase tracking-widest ${team.payment_status === 'verified' ? 'text-green-500' : 'text-yellow-500'}`}>
                        {team.payment_status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-zinc-900/50 rounded border border-zinc-800">
                      <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Format</span>
                      <span className="text-xs text-white font-mono uppercase tracking-widest">{team.tournaments?.format}</span>
                    </div>
                    {team.room_slot && (
                      <div className="flex items-center justify-between p-3 bg-brand/10 rounded border border-brand/20">
                        <span className="text-xs text-brand font-bold uppercase tracking-widest">Assigned Slot</span>
                        <span className="text-sm text-white font-bold uppercase tracking-widest">Slot {team.room_slot}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-full md:w-2/3 grid grid-cols-2 gap-4">
                  {team.tournament_players?.map((player: any, idx: number) => (
                    <div key={idx} className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg">
                      <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">
                        {player.is_substitute ? "Substitute" : `Player ${idx + 1}`}
                      </p>
                      <p className="text-white font-bold">{player.player_name}</p>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          {matchHistory.length === 0 ? (
            <div className="text-center py-12 border border-zinc-800 rounded-lg bg-zinc-900/50">
              <Trophy className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
              <p className="text-zinc-500 font-sans">No matches played yet.</p>
            </div>
          ) : (
            matchHistory.map((result) => (
              <div key={result.id} className="glass-card border border-zinc-800 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-brand font-bold uppercase tracking-widest px-2 py-0.5 border border-brand/30 bg-brand/10">
                      {result.tournament_matches?.tournaments?.name}
                    </span>
                    <span className="text-xs text-zinc-500 font-sans flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatDateTime(result.tournament_matches?.scheduled_time)}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold uppercase text-white">{result.tournament_matches?.round_name}</h3>
                  <p className="text-sm text-zinc-400 font-mono mt-1">Map: {result.tournament_matches?.map_name}</p>
                </div>
                
                <div className="flex gap-4">
                  <div className="text-center p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 min-w-[80px]">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Kills</p>
                    <p className="text-xl font-bold text-white flex items-center justify-center gap-1">
                      <Target className="h-4 w-4 text-brand" /> {result.kills}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 min-w-[80px]">
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Placement</p>
                    <p className="text-xl font-bold text-white">#{result.placement}</p>
                  </div>
                  <div className="text-center p-3 bg-brand/10 rounded-lg border border-brand/30 min-w-[80px]">
                    <p className="text-[10px] text-brand font-bold uppercase tracking-widest mb-1">Points</p>
                    <p className="text-xl font-bold text-brand">{result.points}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
