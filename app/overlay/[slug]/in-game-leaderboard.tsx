"use client";

import { useMemo, useRef, useState, useLayoutEffect, useEffect } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Flip } from "gsap/Flip";
import { RankChangeIndicator } from "./rank-change-indicator";
import { getPlacementPoints } from "@/lib/utils";

gsap.registerPlugin(useGSAP, Flip);

export function InGameLeaderboard({ data, round, overlayStyle = "modern" }: { data: any; round: string; overlayStyle?: "modern" | "classic" }) {
  const { teams, matches, matchResults, players, tournament } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  const leaderboard = useMemo(() => {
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
      .sort((a, b) => {
        if (b.total_kills !== a.total_kills) return b.total_kills - a.total_kills;
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        return (b.total_pos_pts || 0) - (a.total_pos_pts || 0);
      })
      .slice(0, 16); // Standard 16 teams for right-side view
  }, [teams, matches, matchResults, round]);

  const [renderedLeaderboard, setRenderedLeaderboard] = useState(leaderboard);
  const flipState = useRef<Flip.FlipState | null>(null);
  const isSecondHalf = useRef(false);
  const hasEntered = useRef(false);
  const pointsChangedRef = useRef<string[]>([]);

  const [previousRanks, setPreviousRanks] = useState<Record<string, number>>({});
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [showIndicators, setShowIndicators] = useState(false);

  const transitionStyle = tournament?.point_system?.overlay_transition || "slide";

  // Capture Flip state before triggering render with new data
  useLayoutEffect(() => {
    const isDifferent = JSON.stringify(leaderboard) !== JSON.stringify(renderedLeaderboard);
    if (isDifferent && !isSecondHalf.current) {
      // Find teams whose points changed
      const ptsChanged: string[] = [];
      leaderboard.forEach((newTeam) => {
        const oldTeam = renderedLeaderboard.find(t => t.id === newTeam.id);
        if (oldTeam && oldTeam.total_kills !== newTeam.total_kills) {
          ptsChanged.push(newTeam.id);
        }
      });
      pointsChangedRef.current = ptsChanged;

      // 1. Calculate previous ranks from current renderedLeaderboard before updating
      const prevRanks: Record<string, number> = {};
      renderedLeaderboard.forEach((team, index) => {
        prevRanks[team.id] = index + 1;
      });
      setPreviousRanks(prevRanks);
      setIsInitialLoad(false);
      setShowIndicators(false); // Hide during flip animation

      if (transitionStyle === "flip") {
        // Find rows with rank changes in the current renderedLeaderboard
        const changedTargets: string[] = [];
        leaderboard.forEach((newTeam, newIndex) => {
          const currentRank = newIndex + 1;
          const prevRank = prevRanks[newTeam.id];
          if (prevRank !== undefined && prevRank !== currentRank) {
            changedTargets.push(`[data-flip-id="${newTeam.id}"]`);
          }
        });

        if (changedTargets.length > 0) {
          // Animate first half (0 to 90)
          gsap.fromTo(changedTargets,
            { rotationX: 0, transformPerspective: 1000 },
            {
              rotationX: 90,
              duration: 0.8,
              ease: "power2.in",
              onComplete: () => {
                isSecondHalf.current = true;
                setRenderedLeaderboard(leaderboard);
              }
            }
          );
        } else {
          // No targets changed, just update data
          setRenderedLeaderboard(leaderboard);
          setShowIndicators(true);
        }
      } else {
        // 2. Capture Flip state and trigger render (Slide)
        flipState.current = Flip.getState('[data-flip-id]');
        setRenderedLeaderboard(leaderboard);
      }
    }
  }, [leaderboard, renderedLeaderboard, transitionStyle]);

  useEffect(() => {
    if (showIndicators) {
      const timer = setTimeout(() => {
        setShowIndicators(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showIndicators]);

  useGSAP(() => {
    if (renderedLeaderboard.length === 0) return;

    if (isSecondHalf.current) {
      // Find rows with rank changes in the new renderedLeaderboard
      const changedTargets: string[] = [];
      renderedLeaderboard.forEach((team, index) => {
        const currentRank = index + 1;
        const prevRank = previousRanks[team.id];
        if (prevRank !== undefined && prevRank !== currentRank) {
          changedTargets.push(`[data-flip-id="${team.id}"]`);
        }
      });

      if (changedTargets.length > 0) {
        // Set starting rotation to -90 (since they just re-rendered)
        gsap.set(changedTargets, { rotationX: -90, transformPerspective: 1000 });
        // Animate second half (-90 to 0)
        gsap.to(changedTargets, {
          rotationX: 0,
          duration: 0.8,
          ease: "power2.out",
          onComplete: () => {
            setShowIndicators(true);
          }
        });
      } else {
        setShowIndicators(true);
      }

      // Flash points text when they are rotating back
      const ptsTargets = pointsChangedRef.current.map(id => `[data-pts-id="${id}"]`);
      if (ptsTargets.length > 0) {
        gsap.fromTo(ptsTargets,
          { scale: 1.3, color: "var(--theme-primary, #E60028)" },
          { scale: 1, color: "#FFFFFF", duration: 0.6, ease: "power2.out", delay: 0.2, clearProps: "all" }
        );
      }
      pointsChangedRef.current = [];
      isSecondHalf.current = false;
    } else if (flipState.current) {
      // Execute FLIP animation (Slide)
      Flip.from(flipState.current, {
        duration: 1.2,
        ease: "power3.inOut",
        targets: '[data-flip-id]',
        scale: true,
        zIndex: 10,
        onComplete: () => {
          setShowIndicators(true);
        }
      });

      // Flash points text in slide mode
      const ptsTargets = pointsChangedRef.current.map(id => `[data-pts-id="${id}"]`);
      if (ptsTargets.length > 0) {
        gsap.fromTo(ptsTargets,
          { scale: 1.3, color: "var(--theme-primary, #E60028)" },
          { scale: 1, color: "#FFFFFF", duration: 0.6, ease: "power2.out", delay: 0.4, clearProps: "all" }
        );
      }
      pointsChangedRef.current = [];
      flipState.current = null;
    } else if (!hasEntered.current) {
      // Initial entry animation
      const tl = gsap.timeline({ 
        defaults: { ease: "power3.out" },
        onComplete: () => {
          hasEntered.current = true;
        }
      });
      
      const entryElements = [
        '[data-hud-element="in-game-panel"]',
        '[data-flip-id]'
      ];
      
      gsap.set(entryElements, { autoAlpha: 0 });
      gsap.set('[data-hud-element="in-game-panel"]', { xPercent: 20 });
      gsap.set('[data-flip-id]', { xPercent: 10 });

      tl.to('[data-hud-element="in-game-panel"]', { autoAlpha: 1, xPercent: 0, duration: 0.8, ease: "power2.out" })
        .to('[data-flip-id]', { autoAlpha: 1, xPercent: 0, duration: 0.5, stagger: 0.08 }, "-=0.4");
    }

    // Flash points on updates where no row animations (slide or flip) are running
    if (pointsChangedRef.current.length > 0 && !isSecondHalf.current && !flipState.current) {
      const ptsTargets = pointsChangedRef.current.map(id => `[data-pts-id="${id}"]`);
      gsap.fromTo(ptsTargets,
        { scale: 1.3, color: "var(--theme-primary, #E60028)" },
        { scale: 1, color: "#FFFFFF", duration: 0.6, ease: "power2.out", clearProps: "all" }
      );
      pointsChangedRef.current = [];
    }
  }, { scope: containerRef, dependencies: [renderedLeaderboard] });

  if (renderedLeaderboard.length === 0) return null;

  return (
    <div ref={containerRef} className="inline-flex flex-col items-end pointer-events-none p-4">
      
      {/* Container */}
      <div data-hud-element="in-game-panel" className="w-[500px] flex flex-col shadow-[0_0_30px_rgba(0,0,0,0.8)] backdrop-blur-md rounded-lg overflow-hidden border border-white/10">
        
        {/* Header */}
        <div className="flex backdrop-blur-md text-white h-12 items-center px-2 font-oswald text-base tracking-wider font-bold border-b border-black/50" style={{ backgroundColor: 'var(--theme-ingame-header)' }}>
          <div className="w-14 text-center shrink-0">#</div>
          <div className="flex-1 pl-2">TEAMS</div>
          <div className="w-20 text-center text-black bg-white/20 h-full flex items-center justify-center border-l border-white/20">KILL PTS</div>
        </div>

        {/* Rows */}
        <div className="flex flex-col relative">
          {renderedLeaderboard.map((team, idx) => {
            const bgClass = 'bg-[#1a1a1a]/80 text-white';
            const numClass = 'text-white';
            const teamPlayers = players?.filter((p: any) => p.team_id === team.id) || [];

            return (
              <div key={team.id} data-flip-id={team.id} className={`flex items-center h-12 px-2 border-b border-black/50 w-full ${bgClass}`}>
                
                <div className="w-14 flex items-center justify-center gap-1.5 font-oswald font-bold text-xl shrink-0">
                  <RankChangeIndicator
                    previousRank={previousRanks[team.id]}
                    currentRank={idx + 1}
                    isInitialLoad={isInitialLoad}
                    show={showIndicators}
                  />
                  <span>{idx + 1}</span>
                </div>
                
                <div className="flex-1 flex items-center gap-3 pl-2 overflow-hidden border-l border-black/50 h-full">
                  {team.logo_url ? (
                    <img src={team.logo_url} className="w-8 h-8 object-cover aspect-square rounded" />
                  ) : (
                    <div className={`w-8 h-8 rounded bg-white/10 flex items-center justify-center font-bold text-xs text-white`}>
                      {team.team_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span className={`font-oswald text-xl font-medium tracking-wide truncate text-white drop-shadow-md`}>
                    {team.team_name}
                  </span>

                  {/* 4 Player Alive Indicators */}
                  <div className="ml-auto flex gap-1 pr-2 shrink-0 items-center">
                    {Array.from({ length: 4 }).map((_, pIdx) => {
                      const player = teamPlayers[pIdx];
                      const isAlive = player ? (tournament?.point_system?.alive_players?.[player.id] !== false) : true;
                      
                      return (
                        <div 
                          key={pIdx} 
                          className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                            isAlive 
                              ? "bg-green-500 shadow-[0_0_8px_#22c55e]" 
                              : "bg-zinc-800 border border-zinc-700/40"
                          }`}
                          title={player ? `${player.ign}: ${isAlive ? 'Alive' : 'Dead'}` : 'Player'}
                        />
                      );
                    })}
                  </div>
                </div>
                
                <div 
                  data-pts-id={team.id}
                  className={`w-20 text-center font-oswald text-3xl font-bold border-l border-black/50 h-full flex items-center justify-center drop-shadow-md ${numClass}`}
                >
                  {team.total_kills}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}
