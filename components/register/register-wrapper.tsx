"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { GoogleLogin } from "@/components/auth/google-login";
import { RegistrationForm } from "@/components/register/registration-form";
import { Loader2 } from "lucide-react";

export function RegisterWrapper({ tournamentId, entryFee, tournamentName, slotsAvailable }: any) {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasTeam, setHasTeam] = useState(false);
  const [previousRegistration, setPreviousRegistration] = useState<any>(null);
  const supabase = createBrowserClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      checkUserTeam(session?.user?.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      checkUserTeam(session?.user?.id);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  async function checkUserTeam(userId: string | undefined) {
    if (!userId) {
      setLoading(false);
      return;
    }
    
    // Check if team already registered by user_id for THIS tournament
    const { data } = await supabase
      .from("tournament_teams")
      .select("id")
      .eq("user_id", userId)
      .eq("tournament_id", tournamentId)
      .maybeSingle();
    
    if (data) {
      setHasTeam(true);
    } else {
      // Fetch most recent registration from ANY other tournament to pre-fill
      const { data: prevTeam } = await supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, logo_url")
        .eq("user_id", userId)
        .neq("tournament_id", tournamentId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (prevTeam) {
        // Fetch players for this previous team
        const { data: prevPlayers } = await supabase
          .from("tournament_players")
          .select("in_game_name, is_substitute")
          .eq("tournament_team_id", prevTeam.id)
          .order("is_substitute", { ascending: true });

        setPreviousRegistration({
          team_name: prevTeam.team_name,
          captain_name: prevTeam.captain_name,
          whatsapp: prevTeam.whatsapp,
          logo_url: prevTeam.logo_url,
          players: (prevPlayers || []).filter(p => !p.is_substitute).map(p => ({ player_name: p.in_game_name })),
          substitute_name: (prevPlayers || []).find(p => p.is_substitute)?.in_game_name || "",
        });
      }
    }
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p>Checking authentication...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md text-center space-y-6 py-12 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-white font-orbitron tracking-wider">Authentication Required</h2>
        <p className="text-zinc-400 font-sans">You must sign in with Google to register your team. We only allow one team registration per account.</p>
        <div className="pt-4">
          <GoogleLogin />
        </div>
      </div>
    );
  }

  if (hasTeam) {
    return (
      <div className="mx-auto max-w-md text-center space-y-6 py-12 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-white font-orbitron tracking-wider text-green-500">Already Registered</h2>
        <p className="text-zinc-400 font-sans">Your account has already registered a team for this tournament.</p>
        <p className="text-zinc-500 text-sm mt-4">If you need to change your team details, please contact support.</p>
        <button 
          onClick={() => supabase.auth.signOut()} 
          className="mt-6 text-sm text-brand hover:underline font-mono"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in-row">
      <div className="flex justify-between items-center bg-zinc-950/80 p-4 rounded-xl border border-zinc-800 shadow-xl">
        <div className="text-sm text-zinc-400 font-mono">
          Logged in as <span className="text-white font-bold">{session.user.email}</span>
        </div>
        <button onClick={() => supabase.auth.signOut()} className="text-xs text-brand font-bold uppercase tracking-widest hover:underline">
          Sign out
        </button>
      </div>
      <RegistrationForm 
        tournamentId={tournamentId}
        entryFee={entryFee} 
        tournamentName={tournamentName} 
        slotsAvailable={slotsAvailable}
        userId={session.user.id}
        previousRegistration={previousRegistration}
      />
    </div>
  );
}
