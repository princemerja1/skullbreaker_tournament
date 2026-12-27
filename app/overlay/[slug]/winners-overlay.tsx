"use client";

import { useMemo, useRef } from "react";
import { Trophy } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import { OverlayBrandLogo } from "@/components/brand/app-logo";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { computeTeamStandings } from "@/lib/standings";

gsap.registerPlugin(useGSAP);

export function WinnersOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, matches, matchResults, stages } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  const winners = useMemo(() => {
    return computeTeamStandings({
      teams,
      matches,
      matchResults,
      pointSystem: tournament?.point_system,
      round,
      stages,
      excludeDisqualified: true,
      preferFinalStageForOverall: true,
      requireMatchesPlayedForSingleRound: true,
    }).slice(0, 3); // Top 3
  }, [teams, matches, matchResults, round, tournament?.point_system, stages]);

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
      
  }, { scope: containerRef, dependencies: [winners.length > 0, round] });

  if (winners.length === 0) return (
    <div className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] flex flex-col items-center justify-center p-12 overflow-hidden bg-transparent">
      <OverlayBackground type={bg} />
    </div>
  );

  return (
    <div ref={containerRef} className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] flex flex-col items-center justify-between px-12 py-10 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 flex flex-col items-center pt-2 max-w-[1720px]">
        <div data-hud-element="title" className="mb-2">
          <OverlayBrandLogo
            orgLogoUrl={tournament?.organizations?.logo_url}
            orgName={tournament?.organizations?.name}
            imgClassName="h-14 max-w-[240px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.8)]"
          />
        </div>
        <h1 data-hud-element="title" className="font-oswald text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-500 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none mb-2 text-center truncate max-w-[1700px]">
          {tournament.name}
        </h1>
        <div data-hud-element="subtitle" className="text-2xl font-oswald tracking-[0.2em] uppercase" style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 15px var(--theme-glow))' }}>
          {round} Champions
        </div>
      </div>

      <div className="relative z-10 flex items-end justify-center gap-16 w-full max-w-6xl mx-auto pb-8 mt-auto">
        
        {/* 2nd Place */}
        {winners[1] && (
          <div data-hud-element="podium-2" className="flex flex-col items-center">
            <div className="text-zinc-300 font-bold text-2xl mb-2">2ND</div>
            <div className="w-60 h-72 bg-zinc-400/10 border-2 border-zinc-400/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-6 relative overflow-hidden shadow-[0_0_30px_-5px_rgba(161,161,170,0.5)]">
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
                <div className="text-zinc-300 font-bold text-4xl">{winners[1].total_points}</div>
              </div>
            </div>
          </div>
        )}

        {/* 1st Place */}
        {winners[0] && (
          <div data-hud-element="podium-1" className="flex flex-col items-center z-10">
            <Trophy data-hud-element="trophy" className="w-16 h-16 text-yellow-500 mb-3 animate-pulse-glow" />
            <div className="text-yellow-500 font-bold text-4xl mb-2">1ST</div>
            <div className="w-72 h-[360px] bg-yellow-500/10 border-2 border-yellow-500/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-8 relative overflow-hidden shadow-[0_0_50px_-5px_rgba(234,179,8,0.5)]">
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
            <div className="w-60 h-64 bg-amber-700/10 border-2 border-amber-700/50 backdrop-blur-md rounded-t-xl flex flex-col items-center p-6 relative overflow-hidden shadow-[0_0_30px_-5px_rgba(180,83,9,0.5)]">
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
                <div className="text-amber-600 font-bold text-3xl">{winners[2].total_points}</div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
