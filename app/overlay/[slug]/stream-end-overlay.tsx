"use client";

import { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Crosshair, Sparkles, BarChart2, Gamepad2, Heart } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { getPlacementPoints } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

export function StreamEndOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, players, matches, matchResults, playerResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  // Calculate Leaderboard
  const leaderboard = useMemo(() => {
    const teamStats = new Map();
    teams.forEach((team: any) => {
      teamStats.set(team.id, { ...team, total_kills: 0, total_points: 0, total_pos_pts: 0, matches_played: 0 });
    });

    const filteredMatches = round === "Overall"
      ? matches
      : round.startsWith("Overall - Day ")
      ? matches.filter((m: any) => (m.match_day || 1) === parseInt(round.replace("Overall - Day ", "")))
      : matches.filter((m: any) => m.round_name === round);
    const filteredMatchIds = new Set(filteredMatches.map((m: any) => m.id));

    matchResults.forEach((result: any) => {
      if (!filteredMatchIds.has(result.match_id)) return;
      const team = teamStats.get(result.team_id);
      if (team) {
        team.total_kills += result.kills;
        team.total_points += result.points;
        team.total_pos_pts += getPlacementPoints(result.placement || 0);
        team.matches_played += 1;
      }
    });

    return Array.from(teamStats.values())
      .filter(team => team.matches_played > 0 || round.startsWith("Overall"))
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        if (b.total_pos_pts !== a.total_pos_pts) return b.total_pos_pts - a.total_pos_pts;
        return b.total_kills - a.total_kills;
      });
  }, [teams, matches, matchResults, round]);

  // Calculate Top Fraggers
  const topFraggers = useMemo(() => {
    const playerStats = new Map();
    players.forEach((player: any) => {
      const team = teams.find((t: any) => t.id === player.team_id);
      playerStats.set(player.id, {
        ...player,
        team_name: team?.team_name || "Unknown",
        total_kills: 0,
        matches_played: 0,
      });
    });

    const filteredMatches = round === "Overall"
      ? matches
      : round.startsWith("Overall - Day ")
      ? matches.filter((m: any) => (m.match_day || 1) === parseInt(round.replace("Overall - Day ", "")))
      : matches.filter((m: any) => m.round_name === round);
    const filteredMatchIds = new Set(filteredMatches.map((m: any) => m.id));

    playerResults.forEach((result: any) => {
      if (!filteredMatchIds.has(result.match_id)) return;
      const player = playerStats.get(result.player_id);
      if (player) {
        player.total_kills += result.kills;
        player.matches_played += 1;
      }
    });

    return Array.from(playerStats.values())
      .filter(p => p.matches_played > 0 && p.total_kills > 0)
      .sort((a, b) => b.total_kills - a.total_kills);
  }, [players, teams, matches, playerResults, round]);

  const topTeam = leaderboard[0];
  const topFragger = topFraggers[0];

  const statsSummary = useMemo(() => {
    const totalKills = leaderboard.reduce((sum, t) => sum + t.total_kills, 0);
    const completedMatches = matches.filter((m: any) => m.status === "completed").length;
    return {
      totalKills,
      completedMatches,
      totalTeams: teams.length,
    };
  }, [leaderboard, matches, teams]);

  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    // Set initial animation properties
    gsap.set("[data-anim='fade-in']", { autoAlpha: 0 });
    gsap.set("[data-anim='slide-up']", { autoAlpha: 0, yPercent: 40 });
    gsap.set("[data-anim='scale-up']", { autoAlpha: 0, scale: 0.85 });
    gsap.set(".thank-you-word", { autoAlpha: 0, y: 100, rotateX: -60 });
    gsap.set(".stats-card", { autoAlpha: 0, y: 50, scale: 0.95 });
    gsap.set(".social-pill", { autoAlpha: 0, scale: 0.7, y: 30 });

    tl.to("[data-anim='fade-in']", { autoAlpha: 1, duration: 1 })
      .to(".thank-you-word", { 
        autoAlpha: 1, 
        y: 0, 
        rotateX: 0, 
        stagger: 0.12, 
        duration: 0.9, 
        ease: "back.out(1.3)" 
      }, "-=0.6")
      .to("[data-anim='slide-up']", { autoAlpha: 1, yPercent: 0, duration: 0.8 }, "-=0.5")
      .to(".stats-card", { 
        autoAlpha: 1, 
        y: 0, 
        scale: 1, 
        stagger: 0.15, 
        duration: 0.7, 
        ease: "back.out(1.1)" 
      }, "-=0.4")
      .to(".social-pill", {
        autoAlpha: 1,
        scale: 1,
        y: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: "back.out(1.4)"
      }, "-=0.3");

    // Continuous floating/glowing animations
    gsap.to(".top-glow-orb", {
      xPercent: 15,
      yPercent: 10,
      duration: 10,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    gsap.to(".bottom-glow-orb", {
      xPercent: -15,
      yPercent: -10,
      duration: 12,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    gsap.to(".floating-skull", {
      y: -15,
      duration: 4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

  }, { scope: containerRef, dependencies: [] });

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 w-full h-full min-h-screen flex flex-col items-center justify-between p-10 md:p-14 overflow-hidden bg-transparent text-white font-sans select-none m-0 border-0"
    >
      <OverlayBackground type={bg} />

      {/* Decorative Floating Glowing Orbs */}
      <div 
        className="top-glow-orb absolute -top-40 -left-40 w-[800px] h-[800px] rounded-full blur-[160px] opacity-40 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
      />
      <div 
        className="bottom-glow-orb absolute -bottom-40 -right-40 w-[900px] h-[900px] rounded-full blur-[180px] opacity-45 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-accent) 0%, transparent 70%)` }}
      />

      {/* Grid Pattern overlay for depth */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Forced 1600px Content Wrapper */}
      <div className="relative z-10 w-[1600px] max-w-full mx-auto h-full flex flex-col justify-between my-auto">
        
        {/* Header Container */}
        <div className="w-full flex flex-col items-center text-center mt-4">
          <div data-anim="fade-in" className="flex items-center gap-3 bg-zinc-950/40 backdrop-blur-2xl border border-white/15 px-6 py-2 rounded-full mb-4 shadow-xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/5 pointer-events-none" />
            <Gamepad2 className="h-5 w-5 text-[var(--theme-primary)] animate-pulse" />
            <span className="text-zinc-300 font-bold uppercase tracking-widest text-base">
              {tournament?.name || "Tournament"}
            </span>
          </div>

          {/* Thank You Title */}
          <h1 className="text-8xl md:text-[105px] font-black uppercase tracking-tighter flex gap-x-6 flex-wrap justify-center py-1 [perspective:1000px] leading-none">
            <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400 drop-shadow-2xl">THANK</span>
            <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-600 drop-shadow-2xl">YOU</span>
            <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400 drop-shadow-2xl">FOR</span>
            <span className="thank-you-word inline-block text-[var(--theme-primary)] drop-shadow-[0_0_40px_var(--theme-glow)]">WATCHING</span>
          </h1>
          <div data-anim="slide-up" className="bg-zinc-950/30 backdrop-blur-xl border border-white/10 px-8 py-3 rounded-2xl w-full mt-3 shadow-lg">
            <p className="text-3xl text-zinc-300 font-semibold uppercase tracking-widest leading-relaxed">
              The action will resume shortly. Stay tuned for upcoming matches and events!
            </p>
          </div>
        </div>

        {/* Stats Cards Showcase (Forced inside 1600px) */}
        <div className="w-full grid grid-cols-3 gap-6 my-auto px-2">
          
          {/* Card 1: Top Team */}
          <div 
            className="stats-card bg-zinc-950/40 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 flex flex-col justify-between shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative overflow-hidden group min-h-[480px]"
          >
            {/* Accent Top Border Glow */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[var(--theme-primary)] to-transparent opacity-80" />
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-zinc-400 font-bold uppercase tracking-widest text-xs block mb-1">TOURNAMENT</span>
                <h3 className="text-2xl font-black uppercase tracking-wider text-white drop-shadow-md">CHAMPION</h3>
              </div>
              <div className="bg-zinc-900/60 border border-white/15 p-3 rounded-2xl shadow-[0_0_20px_var(--theme-glow-light)] backdrop-blur-md">
                <Trophy className="h-8 w-8 text-[var(--theme-primary)]" />
              </div>
            </div>

            <div className="my-6 flex items-center gap-6">
              {topTeam?.logo_url ? (
                <img src={topTeam.logo_url} className="w-24 h-24 rounded-full border border-white/20 object-cover bg-zinc-950 p-1 shadow-2xl" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-zinc-900/80 border border-white/15 flex items-center justify-center font-bold text-zinc-300 text-3xl shadow-2xl backdrop-blur-md">
                  {topTeam?.team_name ? topTeam.team_name.substring(0, 2).toUpperCase() : "SB"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-4xl font-black uppercase tracking-wider text-white truncate drop-shadow-lg">
                  {topTeam?.team_name || "TBD Team"}
                </h2>
                <span className="text-zinc-400 font-bold uppercase tracking-widest text-base block mt-1">
                  Rank #1 Standing
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div className="bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest block mb-1">TOTAL POINTS</span>
                <span className="text-3xl font-mono font-black text-[var(--theme-primary)]">
                  {topTeam?.total_points ?? 0}
                </span>
              </div>
              <div className="bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest block mb-1">TOTAL KILLS</span>
                <span className="text-3xl font-mono font-black text-white">
                  {topTeam?.total_kills ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: MVP / Top Fragger */}
          <div 
            className="stats-card bg-zinc-950/40 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 flex flex-col justify-between shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative overflow-hidden group min-h-[480px]"
          >
            {/* Accent Top Border Glow */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[var(--theme-accent)] to-transparent opacity-80" />
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-zinc-400 font-bold uppercase tracking-widest text-xs block mb-1">TOURNAMENT</span>
                <h3 className="text-2xl font-black uppercase tracking-wider text-white drop-shadow-md">TOP FRAGGER</h3>
              </div>
              <div className="bg-zinc-900/60 border border-white/15 p-3 rounded-2xl shadow-[0_0_20px_var(--theme-glow-light)] backdrop-blur-md">
                <Crosshair className="h-8 w-8 text-[var(--theme-accent)]" />
              </div>
            </div>

            <div className="my-6 flex items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-zinc-900/80 border border-white/15 flex items-center justify-center font-bold text-zinc-300 text-3xl shadow-2xl backdrop-blur-md relative overflow-hidden shrink-0">
                <Crosshair className="h-10 w-10 text-zinc-700 absolute opacity-20 rotate-45" />
                <span className="z-10">{topFragger?.ign ? topFragger.ign.substring(0, 2).toUpperCase() : "MVP"}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-4xl font-black uppercase tracking-wider text-white truncate drop-shadow-lg" title={topFragger?.ign}>
                  {topFragger?.ign || "No Fragger"}
                </h2>
                <span className="text-zinc-400 font-bold uppercase tracking-widest text-base block mt-1 truncate" title={topFragger?.team_name}>
                  {topFragger?.team_name || "Unknown Team"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div className="bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md col-span-2 flex justify-between items-center px-5">
                <div>
                  <span className="text-zinc-400 font-bold text-[10px] uppercase tracking-widest block mb-0.5">ELIMINATIONS</span>
                  <span className="text-[10px] text-zinc-400">Total tournament kills</span>
                </div>
                <span className="text-5xl font-mono font-black text-[var(--theme-accent)] drop-shadow-[0_0_15px_rgba(var(--theme-accent),0.3)]">
                  {topFragger?.total_kills ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Tournament Statistics */}
          <div 
            className="stats-card bg-zinc-950/40 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 flex flex-col justify-between shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative overflow-hidden group min-h-[480px]"
          >
            {/* Accent Top Border Glow */}
            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-50" />
            
            <div className="flex justify-between items-start">
              <div>
                <span className="text-zinc-400 font-bold uppercase tracking-widest text-xs block mb-1">ROUND</span>
                <h3 className="text-2xl font-black uppercase tracking-wider text-white drop-shadow-md">{round} STATS</h3>
              </div>
              <div className="bg-zinc-900/60 border border-white/15 p-3 rounded-2xl shadow-md backdrop-blur-md">
                <BarChart2 className="h-8 w-8 text-zinc-300" />
              </div>
            </div>

            <div className="my-4 space-y-3">
              <div className="flex justify-between items-center bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-zinc-300 font-bold uppercase tracking-wider text-xs">Matches Played</span>
                <span className="text-xl font-mono font-black text-white">{statsSummary.completedMatches}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-zinc-300 font-bold uppercase tracking-wider text-xs">Teams Registered</span>
                <span className="text-xl font-mono font-black text-white">{statsSummary.totalTeams}</span>
              </div>
              <div className="flex justify-between items-center bg-zinc-950/50 p-3 rounded-xl border border-white/10 backdrop-blur-md">
                <span className="text-zinc-300 font-bold uppercase tracking-wider text-xs">Total Frags</span>
                <span className="text-xl font-mono font-black text-[var(--theme-primary)]">{statsSummary.totalKills}</span>
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="flex items-center gap-3 justify-center py-2 text-zinc-400 font-bold uppercase tracking-widest text-xs">
                <Sparkles className="h-4 w-4 text-[var(--theme-primary)] animate-spin-slow" />
                <span>Real-time Tournament Metrics</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
