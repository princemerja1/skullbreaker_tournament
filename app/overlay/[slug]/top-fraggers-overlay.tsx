"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Trophy, User } from "lucide-react";

gsap.registerPlugin(useGSAP);

export function TopFraggersOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { players, teams, matches, playerResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const tiedMVPs = useMemo(() => {
    const playerStats = new Map();
    players.forEach((player: any) => {
      const team = teams.find((t: any) => t.id === player.team_id);
      playerStats.set(player.id, {
        ...player,
        team_name: team?.team_name || "Unknown",
        logo_url: team?.logo_url,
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

    let hasResults = false;
    playerResults.forEach((result: any) => {
      if (!filteredMatchIds.has(result.match_id)) return;
      const player = playerStats.get(result.player_id);
      if (player) {
        player.total_kills += result.kills;
        player.matches_played += 1;
        hasResults = true;
      }
    });

    let fraggers = Array.from(playerStats.values());
    if (hasResults) {
      fraggers = fraggers.filter(p => p.matches_played > 0 && p.total_kills > 0);
    }
    
    fraggers.sort((a, b) => b.total_kills - a.total_kills);
    
    if (fraggers.length === 0) return [];

    const maxKills = fraggers[0].total_kills;
    return fraggers.filter(p => p.total_kills === maxKills);
  }, [players, teams, matches, playerResults, round]);

  // Carousel logic for tied MVPs
  useEffect(() => {
    if (tiedMVPs.length > 1) {
      const interval = setInterval(() => {
         setActiveIdx(current => (current + 1) % tiedMVPs.length);
      }, 5000); // switch every 5s
      return () => clearInterval(interval);
    }
  }, [tiedMVPs.length]);

  const activePlayer = tiedMVPs[activeIdx % tiedMVPs.length] || tiedMVPs[0];

  // Initial Entry Animation
  useGSAP(() => {
    if (!activePlayer) return;
    
    const tl = gsap.timeline();
    gsap.set('[data-hud-element="title"]', { yPercent: -50, autoAlpha: 0 });
    gsap.set('[data-hud-element="mvp-container"]', { scale: 0.9, autoAlpha: 0, yPercent: 10 });
    
    tl.to('[data-hud-element="title"]', { autoAlpha: 1, yPercent: 0, duration: 0.8, ease: "back.out(1.2)" })
      .to('[data-hud-element="mvp-container"]', { scale: 1, autoAlpha: 1, yPercent: 0, duration: 0.8, ease: "back.out(1.2)" }, "-=0.4");
  }, { scope: containerRef, dependencies: [] });

  // Data update / Carousel transition animation
  useGSAP(() => {
    if (!activePlayer) return;
    
    const elements = [
      '[data-hud-element="player-name"]',
      '[data-hud-element="team-info"]',
      '[data-hud-element="kills-box"]',
      '[data-hud-element="avatar-group"]'
    ];

    gsap.from(elements, { 
      autoAlpha: 0, 
      xPercent: -5, 
      duration: 0.6, 
      stagger: 0.1, 
      ease: "power2.out",
      clearProps: "all"
    });
  }, { scope: containerRef, dependencies: [activePlayer?.id, activePlayer?.total_kills] });

  if (!activePlayer) return (
    <div className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-center p-12 overflow-hidden bg-[#0a0a0a]">
        <h1 className="font-oswald text-8xl text-white font-bold tracking-tighter uppercase opacity-30">No Data Available</h1>
    </div>
  );

  return (
    <div ref={containerRef} className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-center p-12 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 w-full max-w-[2400px] flex flex-col items-center scale-[1.2]">
        
        {/* Logo & Title Section */}
        <div data-hud-element="title" className="mb-2">
          <img 
            src={data?.tournament?.organizations?.logo_url || "/SkullBreaker.webp"} 
            alt={data?.tournament?.organizations?.name || "Logo"} 
            className="h-20 max-w-[320px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.8)]" 
          />
        </div>
        <h1 data-hud-element="title" className="font-oswald text-8xl md:text-[8rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-500 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none mb-16">
          {round}
        </h1>

        {/* Large MVP Card */}
        <div className="w-[1000px] h-[500px] flex rounded-xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] border border-white/5 relative" data-hud-element="mvp-container">
          
          {/* Subtle glowing backdrop behind the card */}
          <div className="absolute inset-0 bg-cyan-900/20 blur-3xl pointer-events-none -z-10" />

          {/* Left Pane (Dark slate) */}
          <div className="w-[55%] bg-[#081216] p-12 flex flex-col justify-center relative z-10">
            {/* Trophy & TOP FRAGGER */}
            <div className="flex items-center gap-4 text-teal-400 mb-6 font-oswald font-bold tracking-widest text-2xl drop-shadow-md">
               <Trophy className="w-8 h-8 text-yellow-500" />
               <span className="text-cyan-400">TOP FRAGGER</span>
            </div>
            
            {/* IGN */}
            <h2 className="text-7xl text-white font-oswald font-bold tracking-wider mb-10 uppercase drop-shadow-[0_5px_10px_rgba(0,0,0,0.8)]" data-hud-element="player-name">
               {activePlayer.ign}
            </h2>

            {/* Team Info */}
            <div className="flex items-center gap-6 mb-12" data-hud-element="team-info">
               <div className="w-16 h-16 bg-black rounded-lg flex items-center justify-center p-2 border border-white/10 shadow-lg">
                  {activePlayer.logo_url ? (
                    <img src={activePlayer.logo_url} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-white font-bold">{activePlayer.team_name.substring(0,2).toUpperCase()}</span>
                  )}
               </div>
               <span className="text-3xl text-zinc-300 font-medium font-oswald tracking-wide truncate pr-4">{activePlayer.team_name}</span>
            </div>

            {/* Finishes Box */}
            <div className="border border-yellow-600/50 bg-yellow-900/20 rounded-xl px-6 py-4 inline-flex items-center gap-8 self-start shadow-[0_0_20px_rgba(234,179,8,0.1)]" data-hud-element="kills-box">
               <span className="text-zinc-400 font-oswald tracking-widest uppercase text-xl">TOTAL FINISHES</span>
               <span className="text-yellow-500 font-oswald font-bold text-6xl drop-shadow-[0_0_15px_rgba(234,179,8,0.6)] leading-none">{activePlayer.total_kills}</span>
            </div>
          </div>

          {/* Right Pane (Teal translucent gradient) */}
          <div className="w-[45%] bg-gradient-to-br from-[#123133] to-[#081216] relative flex items-center justify-center border-l border-white/5 overflow-hidden z-10">
            {/* Watermark Logo */}
            {activePlayer.logo_url && (
              <img src={activePlayer.logo_url} className="absolute inset-0 w-full h-full object-contain opacity-5 scale-150 mix-blend-screen" />
            )}
            
            {/* Avatar Silhouette */}
            <div className="flex flex-col items-center z-10" data-hud-element="avatar-group">
              <div className="w-48 h-48 bg-gradient-to-b from-red-600/30 to-transparent rounded-t-full flex flex-col items-center justify-end relative mb-6 pt-8 pb-4">
                 <User className="w-32 h-32 text-red-500/80" /> 
                 <div className="absolute inset-x-0 bottom-0 h-px bg-red-500/50" />
              </div>
              <div className="text-red-500 font-oswald font-bold tracking-widest text-4xl drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]">
                MVP
              </div>
            </div>
          </div>

        </div>

        {/* Carousel Indicators (only show if multiple tied) */}
        {tiedMVPs.length > 1 && (
          <div className="flex gap-4 mt-8">
            {tiedMVPs.map((_, idx) => (
              <div key={idx} className={`w-16 h-2 rounded-full transition-all duration-500 ${idx === activeIdx ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]' : 'bg-white/20'}`} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
