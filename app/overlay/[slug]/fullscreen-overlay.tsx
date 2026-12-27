"use client";

import { useMemo, useRef } from "react";
import { Sparkles, Crosshair } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { computeTeamStandings, computeMvpStandings } from "@/lib/standings";

gsap.registerPlugin(useGSAP);

export function FullScreenOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, players, matches, matchResults, playerResults, stages } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  const fullStandings = useMemo(() => {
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
    });
  }, [teams, matches, matchResults, round, tournament?.point_system, stages]);

  const leaderboard = useMemo(() => fullStandings.slice(0, 15), [fullStandings]);

  const topFraggers = useMemo(() => {
    const teamPointsMap = new Map(fullStandings.map((t: any) => [t.id, t.total_points || 0]));
    return computeMvpStandings({
      players,
      teams,
      matches,
      playerResults,
      teamPointsByTeamId: teamPointsMap,
      round,
      excludeDisqualified: true,
    }).slice(0, 10);
  }, [players, teams, matches, playerResults, round, fullStandings]);

  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    
    const entryElements = [
      '[data-hud-element="left-panel"]',
      '[data-hud-element="right-panel"]',
      '[data-hud-element="leaderboard-row"]',
      '[data-hud-element="fragger-row"]'
    ];
    
    gsap.set(entryElements, { autoAlpha: 0 });
    gsap.set('[data-hud-element="left-panel"]', { xPercent: -10 });
    gsap.set('[data-hud-element="right-panel"]', { xPercent: 10 });
    gsap.set('[data-hud-element="leaderboard-row"]', { xPercent: -5, scale: 0.98 });
    gsap.set('[data-hud-element="fragger-row"]', { xPercent: 5, scale: 0.98 });

    tl.to('[data-hud-element="left-panel"]', { autoAlpha: 1, xPercent: 0, duration: 0.8, ease: "back.out(1.1)" })
      .to('[data-hud-element="right-panel"]', { autoAlpha: 1, xPercent: 0, duration: 0.8, ease: "back.out(1.1)" }, "-=0.6")
      .to('[data-hud-element="leaderboard-row"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.5, stagger: 0.05 }, "-=0.4")
      .to('[data-hud-element="fragger-row"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.5, stagger: 0.08 }, "-=0.8");
      
  }, { scope: containerRef, dependencies: [leaderboard.length > 0, topFraggers.length > 0, round] });

  return (
    <div ref={containerRef} className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] flex flex-col items-center justify-center p-8 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 w-full max-w-[1820px] flex gap-8 h-[960px]">
        
        {/* Left: Leaderboard (Top 15 fit cleanly inside 960px height) */}
        <div data-hud-element="left-panel" className="flex-1 bg-[#0a0a0a]/80 backdrop-blur-xl border border-zinc-800 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col">
          <div className="bg-zinc-900/80 border-b border-zinc-800 px-6 h-14 text-base font-bold uppercase tracking-widest text-zinc-400 flex items-center shrink-0">
            <div className="w-16 text-center">Rank</div>
            <div className="flex-1 pl-3">Team</div>
            <div className="w-24 text-center">Kills</div>
            <div className="w-24 text-center" style={{ color: 'var(--theme-primary)' }}>Pts</div>
          </div>
          <div className="flex-1 flex flex-col p-4 gap-1.5 overflow-hidden">
            {leaderboard.map((team, idx) => (
              <div key={team.id} data-hud-element="leaderboard-row" className="flex items-center px-4 h-12 rounded-lg border shrink-0" style={idx < 3 ? { backgroundColor: 'var(--theme-glow-light)', borderColor: 'var(--theme-glow-light)', boxShadow: '0 0 15px var(--theme-glow-light)' } : { backgroundColor: 'rgba(24, 24, 27, 0.4)', borderColor: 'rgba(39, 39, 42, 0.5)' }}>
                <div className={`w-16 text-center font-bold text-2xl ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'}`}>
                  #{idx + 1}
                </div>
                <div className="flex-1 flex items-center gap-4 overflow-hidden pl-3">
                  {team.logo_url ? (
                    <img src={team.logo_url} className="w-9 h-9 rounded-full border border-zinc-700 object-cover shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-zinc-400 text-sm shrink-0">
                      {team.team_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="font-bold uppercase tracking-wider text-xl text-white truncate">{team.team_name}</span>
                </div>
                <div className="w-24 text-center font-mono text-zinc-300 font-bold text-xl">{team.total_kills}</div>
                <div className="w-24 text-center font-mono font-bold text-2xl" style={{ color: 'var(--theme-primary)' }}>{team.total_points}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Top Fraggers (Top 10 fit cleanly inside 960px height) */}
        <div data-hud-element="right-panel" className="w-[620px] bg-[#0a0a0a]/80 backdrop-blur-xl border border-zinc-800 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col shrink-0">
          <div className="border-b h-16 px-6 flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--theme-glow-light)', borderBottomColor: 'var(--theme-glow-light)' }}>
            <h2 className="text-2xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
              <Crosshair className="h-7 w-7" style={{ color: 'var(--theme-primary)' }} /> Top Fraggers
            </h2>
          </div>
          <div className="flex-1 flex flex-col p-4 gap-2 overflow-hidden">
            {topFraggers.map((player, idx) => (
              <div key={player.id} data-hud-element="fragger-row" className="flex items-center px-4 h-[76px] rounded-xl border bg-zinc-900/40 border-zinc-800/50 relative overflow-hidden shrink-0">
                {idx === 0 && <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent pointer-events-none" />}
                <div className={`w-12 text-center font-bold text-2xl z-10 ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'}`}>
                  {idx + 1}
                </div>
                <div className="flex-1 flex flex-col pl-4 overflow-hidden z-10">
                  <span className="font-bold uppercase tracking-wider text-2xl text-white truncate">{player.ign}</span>
                  <span className="text-sm uppercase tracking-widest text-zinc-400 truncate">{player.team_name}</span>
                </div>
                <div className="w-24 text-center font-mono font-bold text-4xl z-10" style={{ color: 'var(--theme-primary)' }}>{player.total_kills}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
