"use client";

import { useMemo, useRef } from "react";
import { Trophy } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { getPlacementPoints } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

export function WinnersOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, matches, matchResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  const winners = useMemo(() => {
    const teamStats = new Map();
    teams.forEach((team: any) => {
      teamStats.set(team.id, {
        ...team,
        total_kills: 0,
        total_points: 0,
        total_pos_pts: 0,
        matches_played: 0,
      });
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
      })
      .slice(0, 3); // Top 3
  }, [teams, matches, matchResults, round]);

  useGSAP(() => {
    if (winners.length === 0) return;
    
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    
    const entryElements = [
      '[data-hud-element="title"]',
      '[data-hud-element="subtitle"]',
      '[data-hud-element="podium-2"]',
      '[data-hud-element="podium-1"]',
      '[data-hud-element="podium-3"]',
      '[data-hud-element="trophy"]'
    ];
    
    gsap.set(entryElements, { autoAlpha: 0 });
    gsap.set('[data-hud-element="title"]', { yPercent: -50, scale: 0.95 });
    gsap.set('[data-hud-element="subtitle"]', { yPercent: -50, scale: 0.95 });
    gsap.set('[data-hud-element="podium-2"]', { yPercent: 40, scale: 0.9 });
    gsap.set('[data-hud-element="podium-3"]', { yPercent: 40, scale: 0.9 });
    gsap.set('[data-hud-element="podium-1"]', { yPercent: 50, scale: 0.8 });
    gsap.set('[data-hud-element="trophy"]', { scale: 0, yPercent: -20 });

    tl.to('[data-hud-element="title"]', { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.8, ease: "back.out(1.2)" })
      .to('[data-hud-element="subtitle"]', { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.6, ease: "back.out(1.2)" }, "-=0.6")
      // Reveal 2nd and 3rd first
      .to(['[data-hud-element="podium-2"]', '[data-hud-element="podium-3"]'], { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.7, stagger: 0.2, ease: "back.out(1.2)" }, "-=0.2")
      // Reveal 1st dramatically
      .to('[data-hud-element="podium-1"]', { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.9, ease: "back.out(1.5)" }, "-=0.3")
      // Pop trophy
      .to('[data-hud-element="trophy"]', { autoAlpha: 1, scale: 1, yPercent: 0, duration: 0.6, ease: "elastic.out(1, 0.5)" }, "-=0.4");
      
  }, { scope: containerRef, dependencies: [] });

  if (winners.length === 0) return null;

  return (
    <div ref={containerRef} className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-center p-12 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 flex flex-col items-center mt-12 scale-[1.1]">
        <div data-hud-element="title" className="mb-2">
          <img 
            src={tournament?.organizations?.logo_url || "/SkullBreaker.webp"} 
            alt={tournament?.organizations?.name || "Logo"} 
            className="h-20 max-w-[320px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.8)]" 
          />
        </div>
        <h1 data-hud-element="title" className="font-oswald text-8xl md:text-[9rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-500 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none mb-4">
          {tournament.name}
        </h1>
        <div data-hud-element="subtitle" className="text-3xl font-oswald tracking-[0.2em] uppercase mb-16" style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 15px var(--theme-glow))' }}>
          {round} Champions
        </div>
      </div>

      <div className="flex items-end justify-center gap-16 w-full max-w-7xl mx-auto pb-48 scale-[1.3] origin-bottom mt-auto">
        
        {/* 2nd Place */}
        {winners[1] && (
          <div data-hud-element="podium-2" className="flex flex-col items-center">
            <div className="text-zinc-300 font-bold text-2xl mb-2">2ND</div>
            <div className="w-48 h-64 bg-zinc-400/10 border-2 border-zinc-400/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-6 relative overflow-hidden shadow-[0_0_30px_-5px_rgba(161,161,170,0.5)]">
              {winners[1].logo_url ? (
                <img src={winners[1].logo_url} className="w-24 h-24 rounded-full border-4 border-zinc-300 object-cover mb-4" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-zinc-800 border-4 border-zinc-300 flex items-center justify-center text-2xl font-bold text-zinc-400 mb-4">
                  {winners[1].team_name.substring(0, 2).toUpperCase()}
                </div>
              )}
              <h3 className="font-bold uppercase tracking-wider text-xl text-center text-white truncate w-full">
                {winners[1].team_name}
              </h3>
              <div className="mt-auto text-center">
                <div className="text-zinc-400 text-xs tracking-widest uppercase">Points</div>
                <div className="text-zinc-300 font-bold text-3xl">{winners[1].total_points}</div>
              </div>
            </div>
          </div>
        )}

        {/* 1st Place */}
        {winners[0] && (
          <div data-hud-element="podium-1" className="flex flex-col items-center z-10">
            <Trophy data-hud-element="trophy" className="w-16 h-16 text-yellow-500 mb-4 animate-pulse-glow" />
            <div className="text-yellow-500 font-bold text-4xl mb-2">1ST</div>
            <div className="w-64 h-80 bg-yellow-500/10 border-2 border-yellow-500/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-8 relative overflow-hidden shadow-[0_0_50px_-5px_rgba(234,179,8,0.5)]">
              <div className="absolute inset-0 bg-gradient-to-t from-yellow-500/20 to-transparent pointer-events-none" />
              {winners[0].logo_url ? (
                <img src={winners[0].logo_url} className="w-32 h-32 rounded-full border-4 border-yellow-500 object-cover mb-4 z-10 shadow-[0_0_20px_rgba(234,179,8,0.3)]" />
              ) : (
                <div className="w-32 h-32 rounded-full bg-zinc-800 border-4 border-yellow-500 flex items-center justify-center text-4xl font-bold text-yellow-500 mb-4 z-10 shadow-[0_0_20px_rgba(234,179,8,0.3)]">
                  {winners[0].team_name.substring(0, 2).toUpperCase()}
                </div>
              )}
              <h3 className="font-bold uppercase tracking-wider text-2xl text-center text-white truncate w-full z-10">
                {winners[0].team_name}
              </h3>
              <div className="mt-auto text-center z-10">
                <div className="text-yellow-500/80 text-sm tracking-widest uppercase">Points</div>
                <div className="text-yellow-500 font-bold text-5xl">{winners[0].total_points}</div>
              </div>
            </div>
          </div>
        )}

        {/* 3rd Place */}
        {winners[2] && (
          <div data-hud-element="podium-3" className="flex flex-col items-center">
            <div className="text-amber-600 font-bold text-2xl mb-2">3RD</div>
            <div className="w-48 h-56 bg-amber-700/10 border-2 border-amber-700/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-6 relative overflow-hidden shadow-[0_0_30px_-5px_rgba(180,83,9,0.5)]">
              {winners[2].logo_url ? (
                <img src={winners[2].logo_url} className="w-20 h-20 rounded-full border-4 border-amber-600 object-cover mb-4" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-zinc-800 border-4 border-amber-600 flex items-center justify-center text-xl font-bold text-amber-600 mb-4">
                  {winners[2].team_name.substring(0, 2).toUpperCase()}
                </div>
              )}
              <h3 className="font-bold uppercase tracking-wider text-lg text-center text-white truncate w-full">
                {winners[2].team_name}
              </h3>
              <div className="mt-auto text-center">
                <div className="text-amber-600/80 text-xs tracking-widest uppercase">Points</div>
                <div className="text-amber-600 font-bold text-2xl">{winners[2].total_points}</div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
