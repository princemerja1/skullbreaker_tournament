"use client";

import { useMemo, useRef, useState, useLayoutEffect, useEffect } from "react";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Flip } from "gsap/Flip";
import { RankChangeIndicator } from "./rank-change-indicator";

gsap.registerPlugin(useGSAP, Flip);

const TeamRow = ({ 
  team, 
  idx, 
  isLeft, 
  previousRank, 
  isInitialLoad, 
  showIndicators 
}: { 
  team: any; 
  idx: number; 
  isLeft: boolean; 
  previousRank?: number; 
  isInitialLoad: boolean; 
  showIndicators: boolean; 
}) => {
  const isTop2 = idx < 2 && isLeft;
  const posPts = team.total_pos_pts || 0;
  const animAttr = isLeft ? "team-row-left" : "team-row-right";
  const currentRank = isLeft ? idx + 1 : idx + 9;
  
  return (
    <div data-hud-element={animAttr} data-flip-id={team.id} className={`flex items-center h-16 px-4 ${isTop2 ? 'text-white font-extrabold' : 'bg-[#1a1a1a]/80 text-white border-b border-zinc-800'}`} style={isTop2 ? { backgroundColor: 'var(--theme-primary)' } : {}}>
      <div className="w-16 flex items-center justify-center gap-2 font-oswald text-2xl font-bold">
        <RankChangeIndicator
          previousRank={previousRank}
          currentRank={currentRank}
          isInitialLoad={isInitialLoad}
          show={showIndicators}
        />
        <span>{currentRank}</span>
      </div>
      <div className="flex-1 flex items-center gap-4 pl-2 overflow-hidden">
        {team.logo_url ? (
          <img src={team.logo_url} className="w-8 h-8 object-cover aspect-square rounded" />
        ) : (
           <div className={`w-8 h-8 rounded bg-black/20 flex items-center justify-center font-bold text-xs ${isTop2 ? 'text-white' : 'text-zinc-400'}`}>
             {team.team_name.substring(0, 2).toUpperCase()}
           </div>
        )}
        <span className="font-oswald text-3xl font-medium tracking-wide truncate">{team.team_name}</span>
      </div>
      <div className="w-24 text-center font-oswald text-3xl">{team.wwcd}</div>
      <div className="w-24 text-center font-oswald text-3xl">{team.total_kills}</div>
      <div className="w-24 text-center font-oswald text-3xl">{posPts}</div>
      <div 
        data-pts-id={team.id}
        className={`w-24 text-center font-oswald text-3xl font-bold ${isTop2 ? 'text-white drop-shadow-none' : ''}`}
        style={isTop2 ? {} : { color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 5px var(--theme-glow))' }}
      >
        {team.total_points}
      </div>
    </div>
  );
};

const TableHeader = () => (
  <div data-hud-element="table-header" className="flex bg-[#0a0a0a] h-12 items-center px-4 font-oswald text-lg tracking-wider border-b" style={{ color: 'var(--theme-primary)', borderBottomColor: 'var(--theme-glow-light)' }}>
    <div className="w-16 text-center">#</div>
    <div className="flex-1 pl-14">TEAM</div>
    <div className="w-24 text-center">WWCD</div>
    <div className="w-24 text-center">FIN. PTS.</div>
    <div className="w-24 text-center">POS. PTS.</div>
    <div className="w-24 text-center">TOTAL</div>
  </div>
);

export function LeaderboardOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament, teams, matches, matchResults } = data;
  const containerRef = useRef<HTMLDivElement>(null);
  const isClassic = overlayStyle === "classic";

  const leaderboard = useMemo(() => {
    const teamStats = new Map();
    teams.forEach((team: any) => {
      teamStats.set(team.id, {
        ...team,
        total_kills: 0,
        total_points: 0,
        wwcd: 0,
        matches_played: 0,
      });
    });

    const filteredMatches = round === "Overall" 
      ? matches 
      : round.startsWith("Overall - Day ")
      ? matches.filter((m: any) => (m.match_day || 1) === parseInt(round.replace("Overall - Day ", "")))
      : matches.filter((m: any) => m.round_name === round);

    const filteredMatchIds = new Set(filteredMatches.map((m: any) => m.id));

    const pointSystem = tournament?.point_system || {};
    const placementMap = pointSystem.placement || { "1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4, "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1 };

    matchResults.forEach((result: any) => {
      if (!filteredMatchIds.has(result.match_id)) return;
      const team = teamStats.get(result.team_id);
      if (team) {
        team.total_kills += result.kills;
        team.total_points += result.points;
        const posPoints = result.placement ? (placementMap[result.placement.toString()] || 0) : 0;
        team.total_pos_pts = (team.total_pos_pts || 0) + posPoints;
        team.total_penalties = (team.total_penalties || 0) + (result.penalty_points || 0);
        if (result.placement === 1) {
          team.wwcd += 1;
        }
        team.matches_played += 1;
      }
    });

    return Array.from(teamStats.values())
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        if ((b.total_pos_pts || 0) !== (a.total_pos_pts || 0)) return (b.total_pos_pts || 0) - (a.total_pos_pts || 0);
        return b.total_kills - a.total_kills;
      })
      .slice(0, 16); // Top 16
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
        if (oldTeam && oldTeam.total_points !== newTeam.total_points) {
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

  const leftColumn = renderedLeaderboard.slice(0, 8);
  const rightColumn = renderedLeaderboard.slice(8, 16);

  useGSAP(() => {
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
    } else if (renderedLeaderboard.length > 0 && !hasEntered.current) {
      // Initial entry animation
      const tl = gsap.timeline({ 
        defaults: { ease: "power3.out" },
        onComplete: () => {
          hasEntered.current = true;
        }
      });
      
      const entryElements = [
        '[data-hud-element="title"]',
        '[data-hud-element="subtitle"]',
        '[data-hud-element="table-header"]',
        '[data-hud-element="team-row-left"]',
        '[data-hud-element="team-row-right"]'
      ];
      
      gsap.set(entryElements, { autoAlpha: 0 });
      gsap.set('[data-hud-element="title"]', { yPercent: -50, scale: 0.95 });
      gsap.set('[data-hud-element="subtitle"]', { yPercent: -50, scale: 0.95 });
      gsap.set('[data-hud-element="table-header"]', { yPercent: 20 });
      gsap.set('[data-hud-element="team-row-left"]', { xPercent: -15, scale: 0.98 });
      gsap.set('[data-hud-element="team-row-right"]', { xPercent: 15, scale: 0.98 });

      tl.to('[data-hud-element="title"]', { autoAlpha: 1, yPercent: 0, scale: 1, duration: 1.0, ease: "back.out(1.2)" })
        .to('[data-hud-element="subtitle"]', { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.8, ease: "back.out(1.2)" }, "-=0.6")
        .to('[data-hud-element="table-header"]', { autoAlpha: 1, yPercent: 0, duration: 0.8 }, "-=0.6")
        .to('[data-hud-element="team-row-left"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.7, stagger: 0.08 }, "-=0.6")
        .to('[data-hud-element="team-row-right"]', { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.7, stagger: 0.08 }, "-=0.8");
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

  return (
    <div ref={containerRef} className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-center p-12 overflow-hidden">
      
      <OverlayBackground type={bg} />
      
      <div className="relative z-10 w-full max-w-[2200px] flex flex-col items-center mt-8 scale-[1.1]">
        {/* Logo & Title Section */}
        <div data-hud-element="title" className="mb-2">
          <img 
            src={tournament?.organizations?.logo_url || "/SkullBreaker.webp"} 
            alt={tournament?.organizations?.name || "Logo"} 
            className="h-20 max-w-[320px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.8)]" 
          />
        </div>

        <h1 data-hud-element="title" className="font-oswald text-8xl md:text-[9rem] font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-500 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none mb-4">
          OVERALL RANKING
        </h1>
        <div data-hud-element="subtitle" className="text-3xl font-oswald tracking-[0.2em] uppercase mb-16" style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 15px var(--theme-glow))' }}>
          {round}
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-2 gap-8 w-full px-12">
          
          {/* Left Column */}
          <div className="flex flex-col relative min-h-[500px]">
            <TableHeader />
            <div className="flex flex-col">
              {leftColumn.map((team, idx) => (
                <TeamRow 
                  key={team.id} 
                  team={team} 
                  idx={idx} 
                  isLeft={true} 
                  previousRank={previousRanks[team.id]}
                  isInitialLoad={isInitialLoad}
                  showIndicators={showIndicators}
                />
              ))}
            </div>
          </div>

          {/* Right Column */}
          <div className="flex flex-col relative min-h-[500px]">
            <TableHeader />
            <div className="flex flex-col">
              {rightColumn.map((team, idx) => (
                <TeamRow 
                  key={team.id} 
                  team={team} 
                  idx={idx} 
                  isLeft={false} 
                  previousRank={previousRanks[team.id]}
                  isInitialLoad={isInitialLoad}
                  showIndicators={showIndicators}
                />
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
