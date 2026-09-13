"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LeaderboardEntry, Settings } from "@/types";
import { formatRank, getPlacementPoints } from "@/lib/utils";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Medal, Flame, Settings as SettingsIcon, Play, Pause } from "lucide-react";

interface OverlayViewProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function OverlayView({ entries, settings }: OverlayViewProps) {
  const router = useRouter();

  // Set initial states based on database setting
  const initialRound = settings.active_round === "auto" ? "overall" : (settings.active_round as any || "overall");
  const [activeTab, setActiveTab] = useState<"overall" | "r1" | "r2" | "r3">(initialRound);
  const [isRotating, setIsRotating] = useState(settings.active_round === "auto");
  const [rotationSpeed, setRotationSpeed] = useState(12000); // 12 seconds per slide
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");
  const [animTrigger, setAnimTrigger] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  // Poll database settings and score updates every 5 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      router.refresh();
    }, 5000);
    return () => clearInterval(pollInterval);
  }, [router]);

  // Sync state when settings.active_round updates from database
  useEffect(() => {
    const targetRound = settings.active_round || "overall";
    if (targetRound === "auto") {
      setIsRotating(true);
    } else {
      setIsRotating(false);
      setActiveTab((currentTab) => {
        if (currentTab !== targetRound) {
          setAnimTrigger((t) => t + 1);
          return targetRound as any;
        }
        return currentTab;
      });
    }
  }, [settings.active_round]);

  // Auto-rotation timer
  useEffect(() => {
    if (!isRotating) return;

    const tabs: ("overall" | "r1" | "r2" | "r3")[] = ["overall", "r1", "r2", "r3"];
    const interval = setInterval(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        setActiveTab((prev) => {
          const nextIndex = (tabs.indexOf(prev) + 1) % tabs.length;
          setAnimTrigger((t) => t + 1);
          return tabs[nextIndex];
        });
        setIsFadingOut(false);
      }, 500); // 500ms fadeout transition time
    }, rotationSpeed);

    return () => clearInterval(interval);
  }, [isRotating, rotationSpeed]);

  // Force document body styling for overlay transparency in OBS
  useEffect(() => {
    // Disable scrolling
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    // Clear background image that might be inherited from layout body
    document.body.style.backgroundImage = "none";
    document.documentElement.style.backgroundImage = "none";

    // Set background color
    if (theme === "transparent") {
      document.body.style.backgroundColor = "transparent";
      document.documentElement.style.backgroundColor = "transparent";
    } else if (theme === "greenscreen") {
      document.body.style.backgroundColor = "#00ff00";
      document.documentElement.style.backgroundColor = "#00ff00";
    } else {
      document.body.style.backgroundColor = "#09090b";
      document.documentElement.style.backgroundColor = "#09090b";
    }

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      document.body.style.backgroundColor = "";
      document.documentElement.style.backgroundColor = "";
      document.body.style.backgroundImage = "";
      document.documentElement.style.backgroundImage = "";
    };
  }, [theme]);

  const selectTab = (tab: "overall" | "r1" | "r2" | "r3") => {
    setActiveTab(tab);
    setAnimTrigger((t) => t + 1);
  };

  // Compile round specific statistics
  const getRoundData = (round: "r1" | "r2" | "r3") => {
    return entries
      .map((entry) => {
        const kills =
          round === "r1"
            ? entry.r1_kills
            : round === "r2"
            ? entry.r2_kills
            : entry.r3_kills;
        const rank =
          round === "r1"
            ? entry.r1_rank
            : round === "r2"
            ? entry.r2_rank
            : entry.r3_rank;
        const placementPts = getPlacementPoints(rank);
        const roundPoints = kills + placementPts;
        return {
          id: entry.id,
          team: entry.team,
          kills,
          rank,
          placementPts,
          roundPoints,
        };
      })
      .sort((a, b) => {
        if (b.roundPoints !== a.roundPoints) {
          return b.roundPoints - a.roundPoints;
        }
        if (b.placementPts !== a.placementPts) {
          return b.placementPts - a.placementPts;
        }
        return b.kills - a.kills;
      });
  };

  // Divide entries into two columns (1-8 and 9-16) for dual points table layout
  const getDividedTables = () => {
    if (activeTab === "overall") {
      const formatted = entries.map((entry, i) => ({
        id: entry.id,
        team: entry.team,
        rank: entry.rank ?? i + 1,
        posPoints: entry.total_placement,
        kills: entry.total_kills,
        totalPoints: entry.total_points,
        isWinner: i === 0, // Winner Winner Chicken Dinner for overall #1
      }));
      const half = Math.ceil(formatted.length / 2);
      return {
        left: formatted.slice(0, half),
        right: formatted.slice(half),
      };
    } else {
      const formatted = getRoundData(activeTab).map((row, i) => ({
        id: row.id,
        team: row.team,
        rank: i + 1,
        posPoints: row.placementPts,
        kills: row.kills,
        totalPoints: row.roundPoints,
        isWinner: row.rank === 1, // Winner Winner Chicken Dinner for round rank 1
      }));
      const half = Math.ceil(formatted.length / 2);
      return {
        left: formatted.slice(0, half),
        right: formatted.slice(half),
      };
    }
  };

  // Theme styles classes
  const getThemeClass = () => {
    if (theme === "greenscreen") return "bg-[#00ff00]";
    if (theme === "carbon") return "bg-zinc-950 text-white";
    if (theme === "transparent" && settings.banner_url) return "text-white";
    return "bg-gradient-to-br from-zinc-950 via-black to-zinc-900 text-white";
  };

  const getOverlayCardClass = () => {
    if (theme === "greenscreen") return "bg-black/95 border border-zinc-800 text-white";
    return "bg-black/55 border border-red-950/40 text-white shadow-2xl backdrop-blur-md";
  };

  const activeMapName =
    activeTab === "r1"
      ? settings.r1_map
      : activeTab === "r2"
      ? settings.r2_map
      : settings.r3_map;

  const { left, right } = getDividedTables();

  const renderTableColumn = (tableData: any[], startIndexOffset: number) => {
    return (
      <div className="flex-1 flex flex-col h-full">
        {/* Flex Table Header */}
        <div className="flex bg-gradient-to-r from-red-800 to-red-950 text-white font-teko uppercase tracking-widest text-4xl border-b-2 border-red-600 h-20 items-center shadow-lg z-10">
          <div className="text-center w-24 font-bold">Rank</div>
          <div className="flex-1 font-bold pl-6">Team Name</div>
          <div className="text-center w-32 font-bold">Pos</div>
          <div className="text-center w-40 font-bold">Finishes</div>
          <div className="text-center w-40 font-bold bg-red-900/60 h-full flex items-center justify-center">Total</div>
        </div>

        {/* Flex Table Body - rows stretch dynamically to fill remaining height */}
        <div className="flex-1 flex flex-col justify-between font-mono mt-3 gap-3 h-full">
          {tableData.map((row, index) => {
            const displayRank = row.rank;
            const rankColor =
              displayRank === 1
                ? "text-yellow-500 font-extrabold"
                : displayRank === 2
                ? "text-zinc-300 font-bold"
                : displayRank === 3
                ? "text-amber-650 font-bold"
                : "text-zinc-400";

            const globalIndex = startIndexOffset + index;

            return (
              <div
                key={row.id}
                style={{ animationDelay: `${globalIndex * 120}ms` }}
                className="animate-slide-in-row opacity-0 bg-zinc-950/70 border border-zinc-900/60 hover:bg-zinc-900/40 transition-colors flex items-center flex-1 h-full py-2 px-1 shadow-sm"
              >
                {/* Rank Column */}
                <div className={`w-24 text-center font-orbitron font-bold text-3xl ${rankColor}`}>
                  {displayRank === 1 ? (
                    <span className="flex items-center justify-center gap-1">
                      👑 1
                    </span>
                  ) : (
                    <span>{displayRank}</span>
                  )}
                </div>

                {/* Team Column */}
                <div className="flex-1 font-sans font-bold text-zinc-100 pl-4 pr-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-5">
                      {row.team?.logo_url ? (
                        <div className="relative h-20 w-20 flex-shrink-0">
                          <Image
                            src={row.team.logo_url}
                            alt={row.team.team_name}
                            fill
                            sizes="80px"
                            className="rounded-full object-cover border-2 border-zinc-700 bg-zinc-900 shadow-md"
                          />
                        </div>
                      ) : (
                        <div className="h-20 w-20 rounded-full bg-zinc-800 flex items-center justify-center text-2xl text-zinc-400 font-bold border-2 border-zinc-700 shadow-md flex-shrink-0">
                          {row.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                        </div>
                      )}
                      <span className="tracking-wider text-2xl sm:text-3xl truncate max-w-[250px] xl:max-w-[400px]">
                        {row.team?.team_name ?? "—"}
                      </span>
                    </div>
                    
                    {/* WWCD Chicken indicator icon */}
                    {row.isWinner && (
                      <span className="text-base bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-3 py-1 rounded font-mono font-bold animate-pulse flex items-center gap-1.5 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                        🍗 WWCD
                      </span>
                    )}
                  </div>
                </div>

                {/* Pos Points Column */}
                <div className="w-32 text-center text-zinc-300 font-bold font-orbitron text-3xl">
                  {row.posPoints}
                </div>
                    
                {/* Finishes Column */}
                <div className="w-40 text-center text-zinc-400 font-bold font-orbitron text-3xl">
                  {row.kills}
                </div>

                {/* Total Points Column */}
                <div className={`w-40 h-full flex items-center justify-center font-orbitron font-black text-4xl bg-red-950/20 border-l border-red-950/30 ${
                  displayRank === 1 ? "text-yellow-500" : "text-brand-hover"
                }`}>
                  {row.totalPoints}
                </div>
              </div>
            );
          })}

          {/* Empty Rows Padding to keep tables aligned */}
          {tableData.length < 8 &&
            Array.from({ length: 8 - tableData.length }).map((_, i) => {
              const globalIndex = startIndexOffset + tableData.length + i;
              return (
                <div
                  key={`empty-${i}`}
                  style={{ animationDelay: `${globalIndex * 120}ms` }}
                  className="animate-slide-in-row opacity-0 bg-zinc-950/30 border border-zinc-900/60 flex items-center flex-1 h-full py-2 px-1"
                >
                  <div className="w-24 text-center text-zinc-700 font-bold font-orbitron text-3xl">-</div>
                  <div className="flex-1 font-sans text-2xl italic text-zinc-650 pl-6">-</div>
                  <div className="w-32 text-center text-zinc-700 text-3xl">-</div>
                  <div className="w-40 text-center text-zinc-700 text-3xl">-</div>
                  <div className="w-40 text-center text-zinc-700 bg-red-950/5 h-full flex items-center justify-center text-4xl border-l border-red-950/10">-</div>
                </div>
              );
            })}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 w-screen h-screen flex flex-col justify-between p-8 sm:p-10 transition-colors duration-300 overflow-hidden ${getThemeClass()}`}
      style={
        settings.banner_url && theme !== "greenscreen"
          ? {
              backgroundImage: `url(${settings.banner_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
    >
      {/* Background Graphic Vignette Accent or Dark Overlay for Banner */}
      {settings.banner_url && theme !== "greenscreen" ? (
        <div className="absolute inset-0 bg-zinc-950/70 pointer-events-none z-0 backdrop-blur-[2px]" />
      ) : theme === "transparent" ? (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.1)_0%,transparent_70%)] pointer-events-none z-0" />
      ) : null}

      {/* Main Overlay Frame Wrapper (Stretched to take 100% of available viewport heights without scrollbars) */}
      <div className={`flex-1 rounded-3xl p-8 sm:p-10 border-2 flex flex-col justify-between relative z-10 w-full max-w-[2400px] h-full mx-auto overflow-hidden animate-border-pulse ${getOverlayCardClass()}`}>
        
        {/* Top Banner overlay container */}
        <div className="flex items-center justify-between border-b border-red-950/40 pb-6 mb-6">
          {/* Left: Brand/Skullbreaker Logo (Larger esports branding with pulsing glow) */}
          <div className="flex items-center gap-4 animate-logo-glow">
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-24 sm:h-40 w-auto"
              priority
            />
          </div>

          {/* Center: Esports Stylized Header */}
          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-4xl sm:text-6xl lg:text-7xl font-teko uppercase font-black tracking-widest text-white leading-none">
              {settings.tournament_name}
            </div>
            <div className={`text-lg sm:text-2xl lg:text-3xl font-orbitron font-bold text-yellow-500 uppercase tracking-widest mt-2 transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
              {activeTab === "overall" ? "Overall Standings" : `Round ${activeTab.slice(1)} Standings`}
            </div>
          </div>

          {/* Right: Active Tab Standings Status Indicator */}
          <div className="text-right flex flex-col items-end">
            <div className={`flex items-center gap-3 text-sm sm:text-base font-bold text-zinc-300 font-orbitron uppercase tracking-widest bg-red-950/40 border border-red-900/30 px-3.5 py-1.5 rounded-lg transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
              <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-ping" />
              {activeTab !== "overall" ? `MAP: ${activeMapName || "Erangel"}` : "OVERALL STATS"}
            </div>
            <div className="text-xs font-mono text-zinc-500 tracking-widest mt-2 uppercase font-semibold">
              BATTLEGROUNDS MOBILE INDIA
            </div>
          </div>
        </div>

        {/* Dual Column Points Table Grid - takes 100% height of parent */}
        <div 
          className={`flex-1 flex flex-col lg:flex-row gap-8 items-stretch justify-center h-full overflow-hidden transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`} 
          key={`${activeTab}-${animTrigger}`}
        >
          {renderTableColumn(left, 0)}
          {renderTableColumn(right, left.length)}
        </div>

        {/* Footer Branding Strip */}
        <div className="mt-6 pt-4 border-t border-red-950/30 flex items-center justify-between text-xs sm:text-sm text-zinc-500 font-mono">
          <div>ORGANIZED BY: SKULLBREAKER ESPORTS</div>
          <div className="flex items-center gap-2 text-zinc-400 font-semibold">
            <Flame className="h-4 w-4 text-red-600 animate-pulse" />
            COMPETITIVE BGMI LOBBY
          </div>
          <div>YOUTUBE STREAM ENGINE</div>
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS (Only visible on hover/focus - invisible on OBS livestream display) */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">OBS Overlay Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams (hidden unless hovered).</div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Rotation Toggle */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Rotation:</span>
            <button
              onClick={() => setIsRotating(!isRotating)}
              className={`p-1.5 rounded font-bold uppercase tracking-widest text-[9px] flex items-center gap-1 transition-colors ${
                isRotating
                  ? "bg-green-500/10 text-green-400 border border-green-500/30"
                  : "bg-red-500/10 text-red-400 border border-red-500/30"
              }`}
            >
              {isRotating ? (
                <>
                  <Play className="h-3 w-3 fill-current" /> Active
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" /> Paused
                </>
              )}
            </button>
          </div>

          {/* Speed Switcher */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Cycle:</span>
            {[8000, 12000, 20000].map((speed) => (
              <button
                key={speed}
                onClick={() => setRotationSpeed(speed)}
                className={`px-2 py-1 rounded text-[10px] font-mono transition-colors ${
                  rotationSpeed === speed
                    ? "bg-brand text-white font-bold"
                    : "bg-zinc-850 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {speed / 1000}s
              </button>
            ))}
          </div>

          {/* Background Theme Switcher */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Backdrop:</span>
            {(["transparent", "greenscreen", "carbon"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  theme === t
                    ? "bg-brand text-white"
                    : "bg-zinc-850 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {t === "transparent" ? "Dark Glass" : t === "greenscreen" ? "Chroma Key" : "Solid"}
              </button>
            ))}
          </div>
        </div>

        {/* Manual Tab Override Buttons */}
        <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-850">
          {(["overall", "r1", "r2", "r3"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setIsRotating(false); // Pause auto rotation on manual click
                selectTab(tab);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold font-orbitron text-[10px] uppercase tracking-wider transition-all ${
                activeTab === tab
                  ? "bg-brand text-white shadow-lg"
                  : "bg-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab === "overall" ? "Overall" : `Round ${tab.slice(1)}`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
