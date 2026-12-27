"use client";

import { useEffect, useState, useRef } from "react";
import { Skull } from "lucide-react";
import gsap from "gsap";

type EliminationEvent = {
  teamId: string;
  teamName: string;
  logoUrl?: string;
  placement: number;
};

export function TeamEliminationBanner({ 
  teams = [],
  players = [],
  pointSystem = {},
  matchResults = [],
  eliminationDuration = 5, 
  eliminationPosition = "center",
  broadcastElimination
}: { 
  teams?: any[];
  players?: any[];
  pointSystem?: any;
  matchResults?: any[];
  eliminationDuration?: number;
  eliminationPosition?: string;
  broadcastElimination?: any;
}) {
  const [queue, setQueue] = useState<EliminationEvent[]>([]);
  const [currentEvent, setCurrentEvent] = useState<EliminationEvent | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const prevEliminatedTeams = useRef<Set<string>>(new Set());
  const isInitialMount = useRef(true);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  // Handle direct realtime broadcast elimination events (deduplicated)
  useEffect(() => {
    if (broadcastElimination && (broadcastElimination.teamId || broadcastElimination.teamName)) {
      const incomingId = broadcastElimination.teamId || "test-id";
      if (broadcastElimination.placement === 1) return;
      setQueue(prev => {
        if (currentEvent?.teamId === incomingId || prev.some(e => e.teamId === incomingId)) {
          return prev;
        }
        return [...prev, {
          teamId: incomingId,
          teamName: broadcastElimination.teamName || "TEST TEAM",
          logoUrl: broadcastElimination.logoUrl,
          placement: broadcastElimination.placement || Math.max(2, teams.length || 18)
        }];
      });
    }
  }, [broadcastElimination, currentEvent?.teamId, teams.length]);

  // Track eliminated teams from match results, disqualified status, or player alive status
  useEffect(() => {
    if (!teams || teams.length === 0) return;

    const alivePlayersMap = pointSystem?.alive_players || {};
    const currentEliminated = new Set<string>();
    const newEliminations: EliminationEvent[] = [];

    teams.forEach(team => {
      let isEliminated = !!team.is_disqualified;

      const result = matchResults.find((r: any) => r.team_id === team.id);
      if (result && result.placement > 1) {
        isEliminated = true;
      }

      const teamPlayers = players.filter((p: any) => p.team_id === team.id || p.tournament_team_id === team.id);
      if (teamPlayers.length > 0) {
        const allDead = teamPlayers.every((p: any) => alivePlayersMap[p.id] === false || p.is_disqualified);
        if (allDead) {
          isEliminated = true;
        }
      }

      if (isEliminated) {
        currentEliminated.add(team.id);
        if (!isInitialMount.current && !prevEliminatedTeams.current.has(team.id)) {
          const fallbackPlacement = Math.max(2, teams.length - currentEliminated.size + 1);
          newEliminations.push({
            teamId: team.id,
            teamName: team.team_name,
            logoUrl: team.logo_url,
            placement: (result?.placement && result.placement > 1) ? result.placement : fallbackPlacement
          });
        }
      }
    });

    if (isInitialMount.current) {
      isInitialMount.current = false;
      prevEliminatedTeams.current = currentEliminated;

      if (typeof window !== "undefined" && window.location.search.includes("test_elim=true")) {
        const testTeam = teams[0];
        if (testTeam) {
          newEliminations.push({
            teamId: testTeam.id,
            teamName: testTeam.team_name,
            logoUrl: testTeam.logo_url,
            placement: Math.max(2, teams.length)
          });
        }
      }
    } else {
      // Sync to currentEliminated so new matches and revived players reset cleanly
      prevEliminatedTeams.current = currentEliminated;
    }

    if (newEliminations.length > 0) {
      setQueue(prev => {
        const existingIds = new Set(prev.map(e => e.teamId));
        if (currentEvent?.teamId) existingIds.add(currentEvent.teamId);
        const uniqueNew = newEliminations.filter(e => !existingIds.has(e.teamId));
        return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
      });
    }
  }, [teams, players, matchResults, pointSystem]);

  // Process elimination queue sequentially with rapid acceleration if another team is queued
  useEffect(() => {
    if (!isAnimating && queue.length > 0 && !currentEvent) {
      const nextEvent = queue[0];
      console.log("🎬 [TeamEliminationBanner] Processing next elimination event from queue:", nextEvent);
      setQueue(prev => prev.slice(1));
      setCurrentEvent(nextEvent);
      setIsAnimating(true);
    } else if (isAnimating && queue.length > 0 && timelineRef.current) {
      console.log("⚡ [TeamEliminationBanner] Rapid elimination received! Accelerating current banner exit...");
      timelineRef.current.timeScale(2.5);
    }
  }, [isAnimating, queue, currentEvent]);

  // Run GSAP In/Hold/Out timeline when a new currentEvent is set
  useEffect(() => {
    if (!currentEvent || !bannerRef.current) return;

    const bannerEl = bannerRef.current;
    const pos = eliminationPosition.toLowerCase();

    // Determine initial GSAP entrance & exit offsets based on mode (Docked vs Center Sweep)
    let initialVars: gsap.TweenVars = { autoAlpha: 0 };
    let animateInVars: gsap.TweenVars = { autoAlpha: 1, duration: 0.6, ease: "back.out(1.4)" };
    let animateOutVars: gsap.TweenVars = { autoAlpha: 0, duration: 0.5, ease: "power2.in" };

    if (pos.includes("left")) {
      initialVars.x = -1200;
      initialVars.rotateY = -35;
      animateInVars.x = 0;
      animateInVars.rotateY = 0;
      animateOutVars.x = -1200;
    } else if (pos.includes("right")) {
      initialVars.x = 1200;
      initialVars.rotateY = 35;
      animateInVars.x = 0;
      animateInVars.rotateY = 0;
      animateOutVars.x = 1200;
    } else if (pos.includes("top")) {
      initialVars.y = -600;
      animateInVars.y = 0;
      animateOutVars.y = -600;
    } else if (pos.includes("bottom")) {
      initialVars.y = 600;
      animateInVars.y = 0;
      animateOutVars.y = 600;
    } else {
      // Center Pop
      initialVars.scale = 0.3;
      initialVars.rotateX = -45;
      animateInVars.scale = 1;
      animateInVars.rotateX = 0;
      animateOutVars.scale = 0.4;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        console.log("✅ [TeamEliminationBanner] Finished animation for:", currentEvent.teamName);
        timelineRef.current = null;
        setCurrentEvent(null);
        setIsAnimating(false);
      }
    });

    timelineRef.current = tl;

    gsap.set(bannerEl, initialVars);

    tl.to(bannerEl, animateInVars)
      .to(".elimination-flash", { opacity: 0.8, yoyo: true, repeat: 3, duration: 0.15 }, "-=0.3")
      .to(bannerEl, { duration: eliminationDuration }) // Hold duration
      .to(bannerEl, animateOutVars);

  }, [currentEvent, eliminationDuration, eliminationPosition]);

  // Resolve CSS position & alignment classes based on positioning mode
  const pos = eliminationPosition.toLowerCase();
  let positionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"; // default center

  if (pos === "left-docked" || pos === "left") positionClasses = "top-1/2 left-16 -translate-y-1/2";
  else if (pos === "left-sweep" || pos === "left-center") positionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";
  else if (pos === "right-docked" || pos === "right") positionClasses = "top-1/2 right-16 -translate-y-1/2";
  else if (pos === "right-sweep" || pos === "right-center") positionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";
  else if (pos === "top-docked" || pos === "top") positionClasses = "top-16 left-1/2 -translate-x-1/2";
  else if (pos === "top-sweep" || pos === "top-center") positionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";
  else if (pos === "bottom-docked" || pos === "bottom") positionClasses = "bottom-16 left-1/2 -translate-x-1/2";
  else if (pos === "bottom-sweep" || pos === "bottom-center") positionClasses = "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2";

  return (
    <div 
      ref={bannerRef}
      className={`absolute z-50 ${positionClasses} pointer-events-none perspective-1000 ${!currentEvent ? 'opacity-0 invisible' : ''}`}
    >
      {currentEvent && (
        <div className="relative flex items-center gap-8 bg-[#1a1a1a]/95 text-white border border-zinc-800 px-10 py-7 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.95)] overflow-hidden min-w-[750px] backdrop-blur-2xl">
          
          {/* Theme Primary Top Glow Bar */}
          <div 
            className="absolute top-0 left-0 right-0 h-1.5"
            style={{ 
              backgroundColor: 'var(--theme-primary)', 
              boxShadow: '0 0 20px var(--theme-glow)' 
            }} 
          />

          {/* Flash Ambient Accent */}
          <div 
            className="elimination-flash absolute inset-0 opacity-0 pointer-events-none" 
            style={{ background: 'radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)' }}
          />

          {/* Team Logo */}
          {currentEvent.logoUrl ? (
            <img 
              src={currentEvent.logoUrl} 
              alt={currentEvent.teamName} 
              className="w-24 h-24 rounded border border-zinc-700 object-cover aspect-square shadow-xl bg-black/40"
            />
          ) : (
            <div className="w-24 h-24 rounded border border-zinc-700 bg-black/40 flex items-center justify-center font-oswald text-4xl font-bold text-zinc-300 shadow-xl">
              {currentEvent.teamName.substring(0, 2).toUpperCase()}
            </div>
          )}

          {/* Text Details */}
          <div className="flex-1">
            <div 
              className="flex items-center gap-3 font-oswald text-xl uppercase tracking-[0.2em] font-bold mb-1"
              style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 12px var(--theme-glow))' }}
            >
              <Skull className="h-6 w-6 animate-bounce" />
              <span>ALL PLAYERS DOWN</span>
            </div>

            <h3 className="font-oswald text-6xl font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-400 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none truncate max-w-[550px]">
              {currentEvent.teamName}
            </h3>

            <div 
              className="font-oswald text-4xl font-black uppercase tracking-widest mt-2"
              style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 15px var(--theme-glow))' }}
            >
              ELIMINATED
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
