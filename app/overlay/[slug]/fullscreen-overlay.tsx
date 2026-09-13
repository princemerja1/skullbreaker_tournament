"use client";

import { useMemo, useRef } from "react";
import { Sparkles, Crosshair } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

import { getPlacementPoints } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

export function FullScreenOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, players, matches, matchResults, playerResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);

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
      })
      .slice(0, 15);
  }, [teams, matches, matchResults, round]);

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
      .sort((a, b) => b.total_kills - a.total_kills)
      .slice(0, 10);
  }, [players, teams, matches, playerResults, round]);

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
      
  }, { scope: containerRef, dependencies: [] });

  return (
    <div ref={containerRef} className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-center p-12 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 w-full max-w-[2400px] flex gap-12 mt-8 h-[1300px]">
        
        {/* Left: Leaderboard */}
        <div data-hud-element="left-panel" className="flex-1 max-w-[1300px] bg-[#0a0a0a]/80 backdrop-blur-xl border border-zinc-800 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col">
          <div className="bg-zinc-900/80 border-b border-zinc-800 p-6 text-xl font-bold uppercase tracking-widest text-zinc-400 flex items-center">
            <div className="w-24 text-center">Rank</div>
            <div className="flex-1 pl-4">Team</div>
            <div className="w-32 text-center">Kills</div>
            <div className="w-32 text-center" style={{ color: 'var(--theme-primary)' }}>Pts</div>
          </div>
          <div className="flex flex-col p-6 gap-4">
            {leaderboard.map((team, idx) => (
              <div key={team.id} data-hud-element="leaderboard-row" className="flex items-center p-4 rounded-xl border" style={idx < 3 ? { backgroundColor: 'var(--theme-glow-light)', borderColor: 'var(--theme-glow-light)', boxShadow: '0 0 15px var(--theme-glow-light)' } : { backgroundColor: 'rgba(24, 24, 27, 0.4)', borderColor: 'rgba(39, 39, 42, 0.5)' }}>
                <div className={`w-24 text-center font-bold text-4xl ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'}`}>
                  #{idx + 1}
                </div>
                <div className="flex-1 flex items-center gap-6 overflow-hidden pl-4">
                  {team.logo_url ? (
                    <img src={team.logo_url} className="w-14 h-14 rounded-full border border-zinc-700 object-cover" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-zinc-400 text-xl">
                      {team.team_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className="font-bold uppercase tracking-widest text-3xl text-white truncate">{team.team_name}</span>
                </div>
                <div className="w-32 text-center font-mono text-zinc-300 font-bold text-3xl">{team.total_kills}</div>
                <div className="w-32 text-center font-mono font-bold text-4xl" style={{ color: 'var(--theme-primary)' }}>{team.total_points}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Top Fraggers */}
        <div data-hud-element="right-panel" className="w-[800px] bg-[#0a0a0a]/80 backdrop-blur-xl border border-zinc-800 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col">
          <div className="border-b p-8 flex flex-col items-center justify-center" style={{ backgroundColor: 'var(--theme-glow-light)', borderBottomColor: 'var(--theme-glow-light)' }}>
            <h2 className="text-4xl font-bold uppercase tracking-widest text-white flex items-center gap-4">
              <Crosshair className="h-10 w-10" style={{ color: 'var(--theme-primary)' }} /> Top Fraggers
            </h2>
          </div>
          <div className="flex flex-col p-6 gap-4">
            {topFraggers.map((player, idx) => (
              <div key={player.id} data-hud-element="fragger-row" className="flex items-center p-5 rounded-xl border bg-zinc-900/40 border-zinc-800/50 relative overflow-hidden">
                {idx === 0 && <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent pointer-events-none" />}
                <div className={`w-16 text-center font-bold text-3xl z-10 ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'}`}>
                  {idx + 1}
                </div>
                <div className="flex-1 flex flex-col pl-6 overflow-hidden z-10">
                  <span className="font-bold uppercase tracking-wider text-3xl text-white truncate">{player.ign}</span>
                  <span className="text-lg uppercase tracking-widest text-zinc-500 truncate">{player.team_name}</span>
                </div>
                <div className="w-32 text-center font-mono font-bold text-5xl z-10" style={{ color: 'var(--theme-primary)' }}>{player.total_kills}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
