"use client";

import { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Crosshair, Sparkles, BarChart2, Gamepad2, Heart } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function StreamEndOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, players, matches, matchResults, playerResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  // Calculate Leaderboard
  const leaderboard = useMemo(() => {
    const teamStats = new Map();
    teams.forEach((team: any) => {
      teamStats.set(team.id, { ...team, total_kills: 0, total_points: 0, matches_played: 0 });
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
        team.matches_played += 1;
      }
    });

    return Array.from(teamStats.values())
      .filter(team => team.matches_played > 0 || round.startsWith("Overall"))
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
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
      className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-between p-20 overflow-hidden bg-black text-white font-sans"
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
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Header Container */}
      <div className="relative z-10 w-full flex flex-col items-center text-center mt-6">
        <div data-anim="fade-in" className="flex items-center gap-3 bg-zinc-900/60 backdrop-blur-md border border-zinc-800 px-6 py-2.5 rounded-full mb-6 shadow-lg">
          <Gamepad2 className="h-6 w-6 text-[var(--theme-primary)] animate-pulse" />
          <span className="text-zinc-400 font-bold uppercase tracking-widest text-lg">
            {tournament?.name || "Tournament"}
          </span>
        </div>

        {/* Thank You Title */}
        <h1 className="text-9xl md:text-[120px] font-black uppercase tracking-tighter flex gap-x-6 flex-wrap justify-center py-2 [perspective:1000px]">
          <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">THANK</span>
          <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-600">YOU</span>
          <span className="thank-you-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">FOR</span>
          <span className="thank-you-word inline-block text-[var(--theme-primary)] drop-shadow-[0_0_40px_var(--theme-glow)]">WATCHING</span>
        </h1>
        <p data-anim="slide-up" className="text-4xl text-zinc-400 mt-6 font-semibold uppercase tracking-widest max-w-5xl leading-relaxed">
          The action will resume shortly. Stay tuned for upcoming matches and events!
        </p>
      </div>

      {/* Stats Cards Showcase */}
      <div className="relative z-10 w-full max-w-[2350px] grid grid-cols-3 gap-12 my-auto px-6">
        
        {/* Card 1: Top Team */}
        <div 
          className="stats-card bg-[#0b0b0d]/70 backdrop-blur-xl border border-zinc-800/80 rounded-3xl p-12 flex flex-col justify-between shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] relative overflow-hidden group min-h-[550px]"
        >
          {/* Accent Top Border Glow */}
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[var(--theme-primary)] to-transparent opacity-60" />
          
          <div className="flex justify-between items-start">
            <div>
              <span className="text-zinc-500 font-bold uppercase tracking-widest text-sm block mb-1">TOURNAMENT</span>
              <h3 className="text-3xl font-black uppercase tracking-wider text-white">CHAMPION</h3>
            </div>
            <div className="bg-[var(--theme-glow-light)] border border-[var(--theme-primary)]/30 p-4 rounded-2xl shadow-[0_0_20px_var(--theme-glow-light)]">
              <Trophy className="h-10 w-10 text-[var(--theme-primary)]" />
            </div>
          </div>

          <div className="my-10 flex items-center gap-8">
            {topTeam?.logo_url ? (
              <img src={topTeam.logo_url} className="w-28 h-28 rounded-full border border-zinc-700 object-cover bg-zinc-950 p-1" />
            ) : (
              <div className="w-28 h-28 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-zinc-400 text-4xl shadow-inner">
                {topTeam?.team_name ? topTeam.team_name.substring(0, 2).toUpperCase() : "SB"}
              </div>
            )}
            <div>
              <h2 className="text-5xl font-black uppercase tracking-wider text-white truncate max-w-[400px]">
                {topTeam?.team_name || "TBD Team"}
              </h2>
              <span className="text-zinc-500 font-bold uppercase tracking-widest text-lg block mt-1">
                Rank #1 Standing
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-zinc-800/60 pt-6">
            <div className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-900">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest block mb-1">TOTAL POINTS</span>
              <span className="text-4xl font-mono font-black text-[var(--theme-primary)]">
                {topTeam?.total_points ?? 0}
              </span>
            </div>
            <div className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-900">
              <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest block mb-1">TOTAL KILLS</span>
              <span className="text-4xl font-mono font-black text-white">
                {topTeam?.total_kills ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: MVP / Top Fragger */}
        <div 
          className="stats-card bg-[#0b0b0d]/70 backdrop-blur-xl border border-zinc-800/80 rounded-3xl p-10 flex flex-col justify-between shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] relative overflow-hidden group min-h-[520px]"
        >
          {/* Accent Top Border Glow */}
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[var(--theme-accent)] to-transparent opacity-60" />
          
          <div className="flex justify-between items-start">
            <div>
              <span className="text-zinc-500 font-bold uppercase tracking-widest text-sm block mb-1">TOURNAMENT</span>
              <h3 className="text-3xl font-black uppercase tracking-wider text-white">TOP FRAGGER</h3>
            </div>
            <div className="bg-[var(--theme-glow-light)] border border-[var(--theme-accent)]/30 p-4 rounded-2xl shadow-[0_0_20px_var(--theme-glow-light)]">
              <Crosshair className="h-10 w-10 text-[var(--theme-accent)]" />
            </div>
          </div>

          <div className="my-10 flex items-center gap-8">
            <div className="w-28 h-28 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-zinc-400 text-4xl shadow-inner relative overflow-hidden">
              <Crosshair className="h-12 w-12 text-zinc-700 absolute opacity-20 rotate-45" />
              <span className="z-10">{topFragger?.ign ? topFragger.ign.substring(0, 2).toUpperCase() : "MVP"}</span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-5xl font-black uppercase tracking-wider text-white truncate" title={topFragger?.ign}>
                {topFragger?.ign || "No Fragger"}
              </h2>
              <span className="text-zinc-500 font-bold uppercase tracking-widest text-lg block mt-1 truncate" title={topFragger?.team_name}>
                {topFragger?.team_name || "Unknown Team"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-zinc-800/60 pt-6">
            <div className="bg-zinc-950/40 p-4 rounded-xl border border-zinc-900 col-span-2 flex justify-between items-center px-6">
              <div>
                <span className="text-zinc-500 font-bold text-xs uppercase tracking-widest block mb-0.5">ELIMINATIONS</span>
                <span className="text-xs text-zinc-400">Total tournament kills</span>
              </div>
              <span className="text-6xl font-mono font-black text-[var(--theme-accent)] drop-shadow-[0_0_15px_rgba(var(--theme-accent),0.3)]">
                {topFragger?.total_kills ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Tournament Statistics */}
        <div 
          className="stats-card bg-[#0b0b0d]/70 backdrop-blur-xl border border-zinc-800/80 rounded-3xl p-10 flex flex-col justify-between shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] relative overflow-hidden group min-h-[520px]"
        >
          {/* Accent Top Border Glow */}
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-zinc-600 to-transparent opacity-40" />
          
          <div className="flex justify-between items-start">
            <div>
              <span className="text-zinc-500 font-bold uppercase tracking-widest text-sm block mb-1">ROUND</span>
              <h3 className="text-3xl font-black uppercase tracking-wider text-white">{round} STATS</h3>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl shadow-md">
              <BarChart2 className="h-10 w-10 text-zinc-400" />
            </div>
          </div>

          <div className="my-6 space-y-4">
            <div className="flex justify-between items-center bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/60">
              <span className="text-zinc-400 font-bold uppercase tracking-wider text-sm">Matches Played</span>
              <span className="text-2xl font-mono font-black text-white">{statsSummary.completedMatches}</span>
            </div>
            <div className="flex justify-between items-center bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/60">
              <span className="text-zinc-400 font-bold uppercase tracking-wider text-sm">Teams Registered</span>
              <span className="text-2xl font-mono font-black text-white">{statsSummary.totalTeams}</span>
            </div>
            <div className="flex justify-between items-center bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/60">
              <span className="text-zinc-400 font-bold uppercase tracking-wider text-sm">Total Frags</span>
              <span className="text-2xl font-mono font-black text-[var(--theme-primary)]">{statsSummary.totalKills}</span>
            </div>
          </div>

          <div className="border-t border-zinc-800/60 pt-6">
            <div className="flex items-center gap-3.5 justify-center py-2.5 text-zinc-500 font-bold uppercase tracking-widest text-xs">
              <Sparkles className="h-4 w-4 text-[var(--theme-primary)] animate-spin-slow" />
              <span>Real-time Tournament Metrics</span>
            </div>
          </div>
        </div>

      </div>

      {/* Footer & Social Media handles */}
      <div className="relative z-10 w-full flex flex-col items-center gap-6 mt-4 mb-2">
        <div className="flex items-center gap-4 text-zinc-500 font-extrabold uppercase tracking-widest text-lg">
          <Heart className="h-5 w-5 text-[var(--theme-primary)] fill-[var(--theme-primary)] animate-pulse" />
          <span>FOLLOW SKULLBREAKER TOURNAMENTS</span>
        </div>

        {/* Social Pill links with Framer Motion triggers */}
        <div className="flex justify-center gap-6">
          <motion.a 
            href="https://www.instagram.com/skullbreakerrv"
            target="_blank"
            whileHover={{ scale: 1.05, y: -6 }}
            whileTap={{ scale: 0.98 }}
            className="social-pill flex items-center gap-3 bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-6 py-3.5 rounded-2xl transition-colors cursor-pointer text-lg font-bold"
          >
            <svg className="h-6 w-6 text-[#E1306C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            <span className="text-zinc-300">@skullbreakerrv</span>
          </motion.a>

          <motion.a 
            href="https://www.youtube.com/@5kullBreaker"
            target="_blank"
            whileHover={{ scale: 1.05, y: -6 }}
            whileTap={{ scale: 0.98 }}
            className="social-pill flex items-center gap-3 bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-6 py-3.5 rounded-2xl transition-colors cursor-pointer text-lg font-bold"
          >
            <svg className="h-6 w-6 text-[#FF0000]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
            <span className="text-zinc-300">@5kullBreaker</span>
          </motion.a>
        </div>
      </div>
    </div>
  );
}
