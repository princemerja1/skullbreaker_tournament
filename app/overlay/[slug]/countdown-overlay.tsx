"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function CountdownOverlay({ data, round = "Overall", bg = "transparent", overlayStyle = "modern" }: { data: any; round?: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { matches, teams } = data;
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [nextMatch, setNextMatch] = useState<any>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Find the next pending or active match based on the selected round
    const upcomingMatch = matches
      ?.filter((m: any) => (m.status === 'pending' || m.status === 'active') && m.scheduled_time && (
        round === 'Overall' || 
        (round.startsWith("Overall - Day ") && (m.match_day || 1) === parseInt(round.replace("Overall - Day ", ""))) || 
        m.round_name === round
      ))
      ?.sort((a: any, b: any) => new Date(`${a.scheduled_time.substring(0, 19)}+05:30`).getTime() - new Date(`${b.scheduled_time.substring(0, 19)}+05:30`).getTime())[0];

    setNextMatch(upcomingMatch);

    if (!upcomingMatch) {
      setTimeLeft(0);
      return;
    }

    // Explicitly parse the database UTC timestamp as Indian Standard Time (IST) by appending +05:30
    const targetTime = new Date(`${upcomingMatch.scheduled_time.substring(0, 19)}+05:30`).getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = targetTime - now;
      if (diff <= 0) {
        setTimeLeft(0);
      } else {
        setTimeLeft(Math.floor(diff / 1000));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [matches, round]);

  useGSAP(() => {
    // Ultra-premium HUD Entry Animation Sequence
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    
    // Initial State - Set visibility to hidden before animate
    const entryElements = [
      '[data-hud-element="logo"]',
      '[data-hud-element="timer-block"]',
      '[data-hud-element="tab-bar"]',
      '[data-hud-element="team-card"]',
      '[data-hud-element="separator"]',
      '[data-hud-element="status-message"]'
    ];
    
    gsap.set(entryElements, { autoAlpha: 0 });
    gsap.set('[data-hud-element="logo"]', { xPercent: -20, scale: 0.95 });
    gsap.set('[data-hud-element="timer-block"]', { xPercent: 20 });
    gsap.set('[data-hud-element="tab-bar"]', { yPercent: 30 });
    gsap.set('[data-hud-element="team-card"]', { scale: 0.9, yPercent: 15 });
    gsap.set('[data-hud-element="separator"]', { scaleY: 0 });

    tl.to('[data-hud-element="logo"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.8, ease: "back.out(1.2)" })
      .to('[data-hud-element="separator"]', { autoAlpha: 1, scaleY: 1, duration: 0.5 }, "-=0.4")
      .to('[data-hud-element="timer-block"]', { autoAlpha: 1, xPercent: 0, duration: 0.8 }, "-=0.6")
      .to('[data-hud-element="tab-bar"]', { autoAlpha: 1, yPercent: 0, duration: 0.6, ease: "back.out(1.5)" }, "-=0.3")
      .to('[data-hud-element="team-card"]', { autoAlpha: 1, scale: 1, yPercent: 0, duration: 0.5, stagger: 0.03, ease: "back.out(1.2)" }, "-=0.4")
      .to('[data-hud-element="status-message"]', { autoAlpha: 1, duration: 0.5 }, "-=0.2");

    // Continuous subtle breathing animation for timer text to make HUD feel "alive"
    gsap.to('[data-hud-element="timer-text"]', {
      scale: 1.02,
      duration: 1.5,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut"
    });

  }, { scope: containerRef, dependencies: [teams?.length] });

  const formatTime = (seconds: number) => {
    if (seconds <= 0) return "00:00:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const isFinished = timeLeft <= 0;
  const tCount = teams?.length || 0;

  // Dynamic layout parameters based on total team count to guarantee 100% fitting without scroll
  const layout = useMemo(() => {
    if (tCount <= 6) {
      return {
        cols: "grid-cols-6",
        gap: "gap-6",
        logoBoxHeight: "h-36",
        bannerPadding: "py-3 px-3",
        bannerText: "text-lg",
        logoText: "text-4xl",
      };
    } else if (tCount <= 10) {
      return {
        cols: "grid-cols-5",
        gap: "gap-5",
        logoBoxHeight: "h-28",
        bannerPadding: "py-2.5 px-3",
        bannerText: "text-base",
        logoText: "text-3xl",
      };
    } else if (tCount <= 14) {
      return {
        cols: "grid-cols-7",
        gap: "gap-4",
        logoBoxHeight: "h-24",
        bannerPadding: "py-2 px-2.5",
        bannerText: "text-sm",
        logoText: "text-2xl",
      };
    } else if (tCount <= 18) {
      return {
        cols: "grid-cols-9", // 2 rows of 9
        gap: "gap-3",
        logoBoxHeight: "h-20",
        bannerPadding: "py-1.5 px-2",
        bannerText: "text-xs font-bold",
        logoText: "text-xl",
      };
    } else if (tCount <= 24) {
      return {
        cols: "grid-cols-8", // 3 rows of 8
        gap: "gap-2.5",
        logoBoxHeight: "h-16",
        bannerPadding: "py-1 px-1.5",
        bannerText: "text-[11px] font-bold",
        logoText: "text-base",
      };
    } else {
      // 25+ teams
      return {
        cols: "grid-cols-10", // 3 or 4 rows of 10
        gap: "gap-2",
        logoBoxHeight: "h-12",
        bannerPadding: "py-0.5 px-1",
        bannerText: "text-[10px] font-bold",
        logoText: "text-sm",
      };
    }
  }, [tCount]);

  return (
    <div ref={containerRef} className="absolute inset-0 w-full h-full h-screen max-h-screen overflow-hidden bg-transparent select-none m-0 border-0 flex flex-col p-6 pt-8 px-12 justify-between">
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 w-full flex flex-col h-full justify-between">
        {/* Header HUD Block */}
        <div className="flex items-center gap-8 mb-4 relative flex-shrink-0">
          {/* Decorative HUD glow */}
          <div className="absolute -left-12 -top-12 w-64 h-64 bg-[#FFD000]/10 rounded-full blur-3xl pointer-events-none" />
          
          <div data-hud-element="logo" className="relative z-10">
            <img src="/SkullBreaker.webp" alt="Logo" className="w-48 md:w-56 object-contain drop-shadow-[0_0_30px_rgba(0,0,0,0.8)] filter contrast-125" />
          </div>
          
          <div data-hud-element="separator" className="w-[3px] h-24 bg-gradient-to-b from-transparent via-[#FFD000] to-transparent origin-center" />
          
          <div data-hud-element="timer-block" className="flex flex-col justify-center relative z-10">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-2.5 h-2.5 bg-[#FFD000] rotate-45 shadow-[0_0_10px_rgba(255,208,0,0.8)]" />
              <div className="text-[#FFD000] font-oswald text-xl md:text-2xl font-bold tracking-[0.2em] uppercase drop-shadow-[0_0_15px_rgba(255,208,0,0.4)]">
                Starting Soon
              </div>
            </div>
            <div data-hud-element="timer-text" className="text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-400 font-oswald text-6xl md:text-[5.5rem] leading-[0.85] font-bold tracking-tighter drop-shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>
        
        {/* Main Content Area - Dynamic Fit */}
        <div className="flex flex-col w-full relative z-10 flex-1 justify-center min-h-0">
          
          {/* Tabs / Header Bar */}
          <div data-hud-element="tab-bar" className="flex w-full mb-4 text-xl md:text-2xl font-oswald font-bold uppercase tracking-[0.1em] text-white flex-shrink-0">
            <div className="bg-gradient-to-r from-[#FFD000]/20 to-[#FFD000]/5 border-t-[3px] border-l-[3px] border-[#FFD000] py-3 px-8 text-center w-1/2 flex items-center justify-center relative shadow-[0_0_30px_rgba(255,208,0,0.15)] backdrop-blur-md">
              <span className="text-[#FFD000] drop-shadow-[0_0_10px_rgba(255,208,0,0.8)]">PLAYING TEAMS ({tCount})</span>
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#FFD000] rotate-45 shadow-[0_0_10px_rgba(255,208,0,0.8)]" />
              <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-[#FFD000] to-transparent opacity-50" />
            </div>
            <div className="bg-gradient-to-r from-[#00FFFF]/20 to-[#00FFFF]/5 border-t-[3px] border-r-[3px] border-[#00FFFF] py-3 px-8 text-center w-1/2 flex items-center justify-center relative shadow-[0_0_30px_rgba(0,255,255,0.15)] backdrop-blur-md">
              <span className="text-[#00FFFF] drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">{round === 'Overall' ? (nextMatch?.round_name || 'WAITING') : round}</span>
              <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#00FFFF] rotate-45 shadow-[0_0_10px_rgba(0,255,255,0.8)]" />
              <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-l from-[#00FFFF] to-transparent opacity-50" />
            </div>
          </div>
          
          {/* Grid of Teams */}
          <div className={`grid ${layout.cols} ${layout.gap} w-full relative`}>
            {/* HUD Scanline overlay for the grid area */}
            <div className="absolute inset-0 bg-[url('https://transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none mix-blend-overlay z-0" />
            
            {teams?.map((team: any, index: number) => (
              <div key={team.id || index} data-hud-element="team-card" className="flex flex-col relative group z-10">
                {/* Tech corner accents */}
                <div className="absolute -top-0.5 -left-0.5 w-3 h-3 border-t-2 border-l-2 border-cyan-400 opacity-60 z-20 pointer-events-none" />
                <div className="absolute -top-0.5 -right-0.5 w-3 h-3 border-t-2 border-r-2 border-cyan-400 opacity-60 z-20 pointer-events-none" />
                
                {/* Dark background box */}
                <div className={`bg-gradient-to-b from-[#051114]/95 to-[#02080a]/95 border border-cyan-900/50 w-full ${layout.logoBoxHeight} flex flex-col items-center justify-center p-2 shadow-[0_10px_30px_rgba(0,0,0,0.8)] relative overflow-hidden backdrop-blur-xl`}>
                  {/* Subtle inner gradient */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900/10 to-transparent pointer-events-none" />
                  
                  {team.logo_url ? (
                    <img 
                      src={team.logo_url} 
                      alt={team.team_name} 
                      className="max-w-full max-h-full object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.9)] filter brightness-110 z-10" 
                    />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center font-bold text-cyan-900/40 bg-black/60 rounded-lg z-10 border border-cyan-900/20 shadow-inner ${layout.logoText}`}>
                      {team.team_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                
                {/* HUD Banner */}
                <div className={`bg-gradient-to-r from-[#FF4D00] to-[#CC3D00] text-white text-center ${layout.bannerPadding} ${layout.bannerText} uppercase tracking-[0.1em] truncate relative shadow-[0_5px_15px_rgba(255,77,0,0.3)] border-b border-[#FF4D00]/50 z-20 mt-[-1px]`}>
                   <div className="absolute -left-[4px] top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-[#1a0500] border border-[#FF4D00] rotate-45" />
                   <div className="absolute -right-[4px] top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-[#1a0500] border border-[#FF4D00] rotate-45" />
                   <span className="drop-shadow-md">{team.team_name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status Message Overlay (Centered on the grid) */}
        {!nextMatch && !isFinished && (
           <div data-hud-element="status-message" className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none z-30">
             <div className="bg-black/80 backdrop-blur-xl px-16 py-8 rounded-none border-t border-b border-cyan-500/50 shadow-[0_0_50px_rgba(0,255,255,0.1)] relative">
               {/* Tech corners */}
               <div className="absolute top-0 left-0 w-2 h-2 bg-cyan-400" />
               <div className="absolute top-0 right-0 w-2 h-2 bg-cyan-400" />
               <div className="absolute bottom-0 left-0 w-2 h-2 bg-cyan-400" />
               <div className="absolute bottom-0 right-0 w-2 h-2 bg-cyan-400" />
               
               <h2 className="text-5xl font-bold uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-zinc-100 to-zinc-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] font-oswald flex items-center gap-6">
                 <span className="w-4 h-4 bg-red-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                 Waiting for Schedule...
               </h2>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}
