"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { GoogleLogin } from "@/components/auth/google-login";
import { RegistrationForm } from "@/components/register/registration-form";
import { Loader2 } from "lucide-react";

import { getPlacementPoints } from "@/lib/utils";

export function RegisterWrapper({ tournamentId, entryFee, tournamentName, slotsAvailable, isAdmin, customUpiId, customOrgName, customOrgSlug }: any) {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [hasTeam, setHasTeam] = useState(false);
  const [previousRegistration, setPreviousRegistration] = useState<any>(null);
  const [platformUpiId, setPlatformUpiId] = useState<string | null>(null);
  const [isAndroidWebView, setIsAndroidWebView] = useState(false);
  const [isIosWebView, setIsIosWebView] = useState(false);
  const supabase = createBrowserClient();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = navigator.userAgent || navigator.vendor || (window as any).opera;

      const isInstagram = /Instagram/i.test(ua);
      const isFacebook = /FBAN|FBAV/i.test(ua);
      const isDiscord = /Discord/i.test(ua);
      const isWhatsApp = /WhatsApp/i.test(ua);
      const isTelegram = /Telegram/i.test(ua);
      const isGenericWebView = /WebView|wv|iPh.*Mobile.*Safari|Android.*Version\/[0-9.]+/i.test(ua) && !/Safari/i.test(ua);

      const isWebView = isInstagram || isFacebook || isDiscord || isWhatsApp || isTelegram || isGenericWebView;

      if (isWebView) {
        const isAndroid = /Android/i.test(ua);
        const isIos = /iPhone|iPad|iPod/i.test(ua);
        if (isAndroid) {
          setIsAndroidWebView(true);
          const currentUrlWithoutProtocol = window.location.href.replace(/^https?:\/\//, "");
          window.location.href = `intent://${currentUrlWithoutProtocol}#Intent;scheme=https;package=com.android.chrome;end`;
        } else if (isIos) {
          setIsIosWebView(true);
        }
      }
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) {
        setLoading(false);
      } else {
        checkUserTeam(session.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (!session) {
        setLoading(false);
      } else {
        checkUserTeam(session?.user?.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  async function checkUserTeam(userId: string | undefined) {
    if (!userId) {
      setLoading(false);
      return;
    }

    // Fast check: Check if team already registered by user_id for THIS tournament
    const { data } = await supabase
      .from("tournament_teams")
      .select("id")
      .eq("user_id", userId)
      .eq("tournament_id", tournamentId)
      .maybeSingle();

    if (data) {
      setHasTeam(true);
      setLoading(false);
      return;
    }

    // User is authenticated and has no team for this tournament -> UNBLOCK UI IMMEDIATELY!
    setHasTeam(false);
    setLoading(false);

    // Asynchronously fetch previous registration & free slot details in background without blocking initial load
    loadPreviousRegistrationDetails(userId);
  }

  async function loadPreviousRegistrationDetails(userId: string) {
    try {
      const { data: prevTeam } = await supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, logo_url")
        .eq("user_id", userId)
        .neq("tournament_id", tournamentId)
        .neq("payment_status", "rejected")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!prevTeam) {
        const { data: upiContentRes } = await supabase
          .from("content")
          .select("content")
          .eq("slug", "platform-upi-id")
          .maybeSingle();
        if (upiContentRes?.content) {
          setPlatformUpiId(upiContentRes.content);
        }
        return;
      }

      const [playersRes, freeSlotInfo, upiContentRes] = await Promise.all([
        supabase
          .from("tournament_players")
          .select("player_name, is_substitute")
          .eq("tournament_team_id", prevTeam.id)
          .order("is_substitute", { ascending: true })
          .order("created_at", { ascending: true }),
        checkFreeSlotQualification(userId),
        supabase
          .from("content")
          .select("content")
          .eq("slug", "platform-upi-id")
          .maybeSingle(),
      ]);

      if (upiContentRes?.data?.content) {
        setPlatformUpiId(upiContentRes.data.content);
      }

      const prevPlayers = playersRes.data || [];

      setPreviousRegistration({
        team_name: prevTeam.team_name,
        captain_name: prevTeam.captain_name,
        whatsapp: prevTeam.whatsapp,
        logo_url: prevTeam.logo_url,
        players: prevPlayers.filter(p => !p.is_substitute).map(p => ({ player_name: p.player_name })),
        substitute_name: prevPlayers.find(p => p.is_substitute)?.player_name || "",
        has_free_slot: freeSlotInfo.userHasFreeSlot,
        free_slot_value: freeSlotInfo.freeSlotValue,
        free_slot_source_tournament_id: freeSlotInfo.freeSlotSourceTournamentId,
        free_slot_source_tournament_name: freeSlotInfo.freeSlotSourceTournamentName,
      });
    } catch (err) {
      console.error("Failed to background-load previous registration details:", err);
    }
  }

  async function checkFreeSlotQualification(userId: string) {
    if (entryFee <= 0) {
      return { userHasFreeSlot: false, freeSlotValue: 0 };
    }

    const { data: currentTourney } = await supabase
      .from("tournaments")
      .select("game, org_id")
      .eq("id", tournamentId)
      .single();
    const currentGame = currentTourney?.game;
    if (!currentGame) return { userHasFreeSlot: false, freeSlotValue: 0 };

    let tourneyQuery = supabase
      .from("tournaments")
      .select("id, name, entry_fee, prize_distribution")
      .eq("status", "completed")
      .ilike("game", currentGame.trim())
      .neq("id", tournamentId);

    if (currentTourney.org_id) {
      tourneyQuery = tourneyQuery.eq("org_id", currentTourney.org_id);
    } else {
      tourneyQuery = tourneyQuery.is("org_id", null);
    }

    const { data: lastCompletedTournaments } = await tourneyQuery
      .order("created_at", { ascending: false })
      .limit(10);

    if (!lastCompletedTournaments || lastCompletedTournaments.length === 0) {
      return { userHasFreeSlot: false, freeSlotValue: 0 };
    }

    for (const targetTourney of lastCompletedTournaments) {
      const { data: userParticipation } = await supabase
        .from("tournament_teams")
        .select("id")
        .eq("tournament_id", targetTourney.id)
        .eq("user_id", userId)
        .eq("payment_status", "verified")
        .limit(1);

      if (!userParticipation || userParticipation.length === 0) {
        continue;
      }

      // Check if user has already claimed a free slot from this targetTourney in a non-rejected registration
      const { data: existingClaim } = await supabase
        .from("tournament_teams")
        .select("id")
        .eq("user_id", userId)
        .eq("free_slot_source_tournament_id", targetTourney.id)
        .neq("payment_status", "rejected")
        .limit(1);

      if (existingClaim && existingClaim.length > 0) {
        // Free slot from this source tournament was already claimed
        continue;
      }

      const [{ data: matches }, { data: lastTeams }] = await Promise.all([
        supabase.from("tournament_matches").select("id").eq("tournament_id", targetTourney.id),
        supabase.from("tournament_teams").select("id, user_id").eq("tournament_id", targetTourney.id).eq("payment_status", "verified"),
      ]);

      const matchIds = matches?.map(m => m.id) || [];
      if (matchIds.length > 0 && lastTeams && lastTeams.length > 0) {
        const { data: results } = await supabase
          .from("match_results")
          .select("team_id, kills, points, placement")
          .in("match_id", matchIds);

        const teamStats = new Map();
        lastTeams.forEach(team => {
          teamStats.set(team.id, { ...team, total_points: 0, total_kills: 0, total_placement_points: 0 });
        });

        results?.forEach(result => {
          const team = teamStats.get(result.team_id);
          if (team) {
            team.total_points += result.points;
            team.total_kills += result.kills;
            team.total_placement_points += getPlacementPoints(result.placement || 0);
          }
        });

        const sortedWinners = Array.from(teamStats.values())
          .sort((a, b) => {
            if (b.total_points !== a.total_points) return b.total_points - a.total_points;
            if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
            return b.total_kills - a.total_kills;
          });

        const userWinnerIndex = sortedWinners.findIndex(w => w.user_id === userId);
        if (userWinnerIndex !== -1) {
          const rank = userWinnerIndex + 1;
          const rawDist = targetTourney.prize_distribution || {};
          const prizes: Record<string, { amount: number; free_slot?: boolean }> = {};
          let parsedDist = rawDist;
          if (typeof rawDist === "string") {
            try { parsedDist = JSON.parse(rawDist); } catch { parsedDist = {}; }
          }
          for (const [rankKey, val] of Object.entries(parsedDist || {})) {
            if (typeof val === "number" || typeof val === "string") {
              prizes[rankKey] = { amount: Number(val), free_slot: false };
            } else if (val && typeof val === "object") {
              prizes[rankKey] = {
                amount: Number((val as any).amount) || 0,
                free_slot: !!(val as any).free_slot,
              };
            }
          }

          const prizeConfig = prizes[String(rank)];
          if (prizeConfig && prizeConfig.free_slot) {
            return {
              userHasFreeSlot: true,
              freeSlotValue: targetTourney.entry_fee || 0,
              freeSlotSourceTournamentId: targetTourney.id,
              freeSlotSourceTournamentName: targetTourney.name,
            };
          }
        }
      }
    }

    return { userHasFreeSlot: false, freeSlotValue: 0 };
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin mb-4" />
        <p>Checking authentication...</p>
      </div>
    );
  }

  if (isAndroidWebView) {
    return (
      <div className="mx-auto max-w-md text-center space-y-6 py-12 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 shadow-2xl">
        <Loader2 className="h-8 w-8 animate-spin text-brand mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white font-orbitron tracking-wider">Redirecting...</h2>
        <p className="text-zinc-400 font-sans text-sm">
          Opening registration page in Google Chrome to enable secure sign-in.
        </p>
      </div>
    );
  }

  if (isIosWebView) {
    return (
      <div className="mx-auto max-w-md text-center space-y-6 py-12 rounded-xl border border-zinc-800 bg-zinc-900/90 p-8 shadow-2xl">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-brand/10 flex items-center justify-center text-brand animate-pulse">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-white font-orbitron tracking-wider">Action Required</h2>
        <p className="text-zinc-300 font-sans text-sm leading-relaxed">
          Google Sign-In is blocked inside app webviews (like Instagram, Discord, or WhatsApp).
        </p>
        <div className="bg-zinc-950/80 p-5 rounded-lg border border-zinc-800 text-left space-y-4 text-xs font-mono text-zinc-400">
          <p className="font-bold text-zinc-200 uppercase tracking-widest text-center border-b border-zinc-800 pb-2">How to open in Safari:</p>
          <div className="flex items-start gap-3">
            <span className="bg-brand/20 text-brand px-2 py-0.5 rounded text-[10px] font-bold">1</span>
            <p>Tap the **Share** icon (usually at the top right <span className="text-zinc-200">···</span> or bottom <span className="text-zinc-200">⎋</span>).</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="bg-brand/20 text-brand px-2 py-0.5 rounded text-[10px] font-bold">2</span>
            <p>Select <strong className="text-brand font-sans">Open in Browser</strong> from the menu options.</p>
          </div>
        </div>
        <p className="text-zinc-500 text-[11px] leading-relaxed">
          Once opened in Safari, you will be able to complete your Google authentication and tournament registration.
        </p>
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
        userEmail={session.user.email}
        previousRegistration={previousRegistration}
        isAdmin={isAdmin}
        customUpiId={customUpiId || platformUpiId}
        customOrgName={customOrgName}
        customOrgSlug={customOrgSlug}
      />
    </div>
  );
}
