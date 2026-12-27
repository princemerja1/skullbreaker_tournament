"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { OverlayBackground } from "./overlay-background";
import { OverlayBrandLogo } from "@/components/brand/app-logo";

gsap.registerPlugin(useGSAP);

function parseScheduledTimestamp(raw: string): number {
  const trimmed = (raw || "").trim();
  if (!trimmed) return NaN;
  // Respect explicit UTC ('Z') or timezone offsets ('+00:00', '+05:30') stored in TIMESTAMPTZ
  if (trimmed.endsWith("Z") || /[+-]\d{2}(?::?\d{2})?$/.test(trimmed)) {
    return new Date(trimmed).getTime();
  }
  return new Date(`${trimmed.substring(0, 19)}+05:30`).getTime();
}

export function CountdownOverlay({
  data,
  round = "Overall",
  bg = "transparent",
  overlayStyle = "modern",
  fallbackMinutes = 5,
}: {
  data: any;
  round?: string;
  bg?: string;
  overlayStyle?: "modern" | "classic";
  fallbackMinutes?: number;
}) {
  const { matches, teams, tournament } = data;
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [nextMatch, setNextMatch] = useState<any>(null);
  const fallbackTargetRef = useRef<number | null>(null);
  
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const normRound = (round || "Overall").trim();
    const nowMs = Date.now();

    // Find the next pending or active match whose scheduled_time is in the future (or active)
    const candidateMatches = (matches || [])
      .filter((m: any) => (m.status === "pending" || m.status === "active") && m.scheduled_time && (
        normRound === "Overall" || 
        (normRound.startsWith("Overall - Day ") && (m.match_day || 1) === parseInt(normRound.replace("Overall - Day ", ""), 10)) || 
        (m.round_name || "").trim() === normRound
      ))
      .sort((a: any, b: any) => parseScheduledTimestamp(a.scheduled_time) - parseScheduledTimestamp(b.scheduled_time));

    const futureMatch = candidateMatches.find((m: any) => parseScheduledTimestamp(m.scheduled_time) > nowMs);
    const upcomingMatch = futureMatch || candidateMatches[0] || null;

    setNextMatch(upcomingMatch);

    let targetTime: number;
    if (futureMatch) {
      fallbackTargetRef.current = null;
      targetTime = parseScheduledTimestamp(futureMatch.scheduled_time);
    } else if (fallbackMinutes > 0) {
      if (!fallbackTargetRef.current) {
        fallbackTargetRef.current = Date.now() + Math.round(fallbackMinutes * 60 * 1000);
      }
      targetTime = fallbackTargetRef.current;
    } else {
      setTimeLeft(0);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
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
  }, [matches, round, fallbackMinutes]);

  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    
    const entryElements = [
      '[data-hud-element="logo"]',
      '[data-hud-element="timer-block"]',
      '[data-hud-element="tab-bar"]',
      '[data-hud-element="team-card"]',
      '[data-hud-element="separator"]',
      '[data-hud-element="status-message"]'
    ];
    
    gsap.set(entryElements, { autoAlpha: 0 });
    gsap.set('[data-hud-element="logo"]', { xPercent: -15, scale: 0.95 });
    gsap.set('[data-hud-element="timer-block"]', { xPercent: 15 });
    gsap.set('[data-hud-element="tab-bar"]', { yPercent: 20 });
    gsap.set('[data-hud-element="team-card"]', { scale: 0.9, yPercent: 10 });
    gsap.set('[data-hud-element="separator"]', { scaleY: 0 });

    tl.to('[data-hud-element="logo"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.7, ease: "back.out(1.2)" })
      .to('[data-hud-element="separator"]', { autoAlpha: 1, scaleY: 1, duration: 0.4 }, "-=0.3")
      .to('[data-hud-element="timer-block"]', { autoAlpha: 1, xPercent: 0, duration: 0.7 }, "-=0.5")
      .to('[data-hud-element="tab-bar"]', { autoAlpha: 1, yPercent: 0, duration: 0.5, ease: "back.out(1.3)" }, "-=0.2")
      .to('[data-hud-element="team-card"]', { autoAlpha: 1, scale: 1, yPercent: 0, duration: 0.4, stagger: 0.02, ease: "back.out(1.2)" }, "-=0.3")
      .to('[data-hud-element="status-message"]', { autoAlpha: 1, duration: 0.4 }, "-=0.2");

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

  // Dynamic Card Sizing for 6-column Grid to fit completely in 1080 height canvas without vertical overflow
  const cardConfig = useMemo(() => {
    if (tCount <= 12) {
      // 1-2 rows of 6
      return {
        gridWidth: "w-full max-w-[960px]",
        gap: "gap-4",
        boxPadding: "p-2",
        boxHeight: "h-32",
        bannerPadding: "py-1.5 px-2.5",
        bannerText: "text-sm font-bold",
        logoText: "text-3xl font-bold",
      };
    } else if (tCount <= 18) {
      // 3 rows of 6
      return {
        gridWidth: "w-full max-w-[920px]",
        gap: "gap-3",
        boxPadding: "p-1.5",
        boxHeight: "h-28",
        bannerPadding: "py-1.5 px-2",
        bannerText: "text-xs font-bold",
        logoText: "text-2xl font-bold",
      };
    } else if (tCount <= 24) {
      // 4 rows of 6
      return {
        gridWidth: "w-full max-w-[880px]",
        gap: "gap-2.5",
        boxPadding: "p-1",
        boxHeight: "h-20",
        bannerPadding: "py-1 px-1.5",
        bannerText: "text-[11px] font-bold",
        logoText: "text-xl font-bold",
      };
    } else {
      // 25+ teams (5+ rows of 6)
      return {
        gridWidth: "w-full max-w-[840px]",
        gap: "gap-2",
        boxPadding: "p-1",
        boxHeight: "h-16",
        bannerPadding: "py-0.5 px-1",
        bannerText: "text-[10px] font-bold",
        logoText: "text-base font-bold",
      };
    }
  }, [tCount]);

  return (
    <div ref={containerRef} className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] overflow-hidden bg-transparent select-none m-0 border-0 flex flex-col justify-start p-10 pl-14">
      {bg !== "transparent" && <OverlayBackground type={bg} />}
      
      {/* Left-Anchored HUD Wrapper (Matches exact screenshot design, completely transparent background) */}
      <div className={`relative z-10 flex flex-col ${cardConfig.gridWidth}`}>
        
        {/* Header HUD Block (Top-Left) - Larger Logo & Scaled Timer */}
        <div className="flex items-center gap-7 mb-7 flex-shrink-0">
          <div data-hud-element="logo" className="relative z-10 flex items-center justify-center">
            <OverlayBrandLogo
              orgLogoUrl={tournament?.organizations?.logo_url}
              orgName={tournament?.organizations?.name}
              imgClassName="h-24 max-w-[260px] object-contain filter drop-shadow-[0_0_25px_rgba(0,0,0,0.85)]"
              wrapperClassName="flex items-center justify-center gap-6"
            />
          </div>
          
          <div data-hud-element="separator" className="w-[4px] h-20 md:h-24 bg-amber-400 opacity-90 origin-center" />
          
          <div data-hud-element="timer-block" className="flex flex-col justify-center relative z-10">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block shadow-[0_0_10px_#fbbf24]" />
              <span className="text-amber-400 font-oswald text-base md:text-lg font-bold tracking-widest uppercase">
                STARTING SOON
              </span>
            </div>
            <div data-hud-element="timer-text" className="text-white font-oswald text-6xl md:text-7xl lg:text-[6.5rem] font-bold tracking-tight leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>
        
        {/* Tabs / Header Bar (Dual-colored bracket headers) */}
        <div data-hud-element="tab-bar" className="flex w-full mb-3.5 font-oswald font-bold uppercase tracking-wider text-white flex-shrink-0">
          <div className="bg-gradient-to-r from-amber-500/25 to-amber-500/5 border-t-2 border-l-2 border-amber-400 py-3 px-7 text-left w-1/2 flex items-center justify-between relative shadow-[0_0_20px_rgba(251,191,36,0.12)] backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="w-3 h-3 bg-amber-400 rotate-45 shadow-[0_0_8px_#fbbf24]" />
              <span className="text-amber-400 text-lg md:text-xl tracking-widest">PLAYING TEAMS</span>
            </div>
            <span className="text-xs md:text-sm text-amber-300/80 font-mono">({tCount})</span>
            <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-amber-400 to-transparent opacity-60" />
          </div>

          <div className="bg-gradient-to-r from-cyan-500/25 to-cyan-500/5 border-t-2 border-r-2 border-cyan-400 py-3 px-7 text-right w-1/2 flex items-center justify-end relative shadow-[0_0_20px_rgba(6,182,212,0.12)] backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span className="text-cyan-400 text-lg md:text-xl tracking-widest">{round === 'Overall' ? (nextMatch?.round_name || 'ROUND 1') : round}</span>
              <div className="w-3 h-3 bg-cyan-400 rotate-45 shadow-[0_0_8px_#06b6d4]" />
            </div>
            <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-l from-cyan-400 to-transparent opacity-60" />
          </div>
        </div>
        
        {/* Fixed 6-Column Team Grid */}
        <div className={`grid grid-cols-6 ${cardConfig.gap} w-full relative`}>
          {teams?.map((team: any, index: number) => (
            <div key={team.id || index} data-hud-element="team-card" className="flex flex-col relative group z-10">
              {/* Square Logo Box */}
              <div className={`bg-[#0a0f16]/95 border border-cyan-900/40 w-full ${cardConfig.boxHeight} flex items-center justify-center ${cardConfig.boxPadding} shadow-lg relative overflow-hidden backdrop-blur-xl`}>
                <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                
                {team.logo_url ? (
                  <img 
                    src={team.logo_url} 
                    alt={team.team_name} 
                    className="w-full h-full object-contain filter brightness-110 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] z-10" 
                  />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center text-cyan-400/50 bg-zinc-950/80 rounded-sm z-10 border border-zinc-800 ${cardConfig.logoText}`}>
                    {team.team_name.substring(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              
              {/* Orange/Red Team Name Banner */}
              <div className={`bg-gradient-to-r from-[#FF4D00] to-[#D93600] text-white text-center ${cardConfig.bannerPadding} ${cardConfig.bannerText} uppercase tracking-wider truncate relative shadow-[0_4px_12px_rgba(255,77,0,0.35)] border-t border-orange-400/40 z-20 mt-[-1px]`}>
                 <span className="drop-shadow">{team.team_name}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Status Message Overlay if waiting */}
        {!nextMatch && !isFinished && (
           <div data-hud-element="status-message" className="mt-5 w-full flex items-center justify-center z-30">
             <div className="bg-black/80 backdrop-blur-xl px-10 py-3.5 border border-cyan-500/40 text-center">
               <h2 className="text-2xl font-bold uppercase tracking-widest text-cyan-400 font-oswald flex items-center gap-3 justify-center">
                 <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
                 Waiting for Schedule...
               </h2>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}
