"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LeaderboardEntry, Settings } from "@/types";
import { getPlacementPoints } from "@/lib/utils";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Settings as SettingsIcon, Play, Pause, Crown } from "lucide-react";

interface WinnerOverlayViewProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function WinnerOverlayView({ entries, settings }: WinnerOverlayViewProps) {
  const router = useRouter();

  // Set initial states based on database setting
  const initialRound = settings.active_round === "auto" ? "overall" : (settings.active_round as any || "overall");
  const [activeTab, setActiveTab] = useState<"overall" | "r1" | "r2" | "r3">(initialRound);
  const [isRotating, setIsRotating] = useState(settings.active_round === "auto");
  const [rotationSpeed, setRotationSpeed] = useState(10000); // 10 seconds per slide
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [animTrigger, setAnimTrigger] = useState(0);

  // Poll database settings every 5 seconds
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
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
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
    };
  }, [theme]);

  // Compute stats for current tab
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
          totalPoints: roundPoints,
        };
      })
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) {
          return b.totalPoints - a.totalPoints;
        }
        if (b.placementPts !== a.placementPts) {
          return b.placementPts - a.placementPts;
        }
        return b.kills - a.kills;
      });
  };

  const getWinner = () => {
    let sorted: any[] = [];
    if (activeTab === "overall") {
      sorted = entries.map((entry, i) => ({
        id: entry.id,
        team: entry.team,
        rank: entry.rank ?? i + 1,
        placementPts: entry.total_placement,
        kills: entry.total_kills,
        totalPoints: entry.total_points,
      })).sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        return b.totalPoints - a.totalPoints;
      });
    } else {
      sorted = getRoundData(activeTab);
    }
    return sorted[0];
  };

  const winner = getWinner();

  const getThemeClass = () => {
    if (theme === "greenscreen") return "bg-[#00ff00]";
    if (theme === "carbon") return "bg-zinc-950 text-white";
    if (theme === "transparent" && settings.banner_url) return "text-white";
    return "bg-gradient-to-br from-zinc-950 via-black to-zinc-900 text-white";
  };

  const activeMapName =
    activeTab === "r1"
      ? settings.r1_map
      : activeTab === "r2"
      ? settings.r2_map
      : settings.r3_map;

  return (
    <div
      className={`fixed inset-0 w-screen h-screen flex flex-col p-8 sm:p-12 transition-colors duration-300 overflow-hidden ${getThemeClass()}`}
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
      {/* Background Dark Overlay */}
      {settings.banner_url && theme !== "greenscreen" ? (
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent pointer-events-none z-0 backdrop-blur-sm" />
      ) : theme === "transparent" ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(220,38,38,0.15)_0%,transparent_70%)] pointer-events-none z-0" />
      ) : null}

      <div className="relative z-10 w-full max-w-[2400px] h-full mx-auto flex flex-col justify-between">
        
        {/* Top Header */}
        <div className="flex items-center justify-between pb-6 mb-6">
          <div className="flex items-center gap-4 animate-logo-glow">
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-24 sm:h-40 w-auto drop-shadow-[0_0_15px_rgba(255,255,255,0.4)]"
              priority
            />
          </div>

          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-4xl sm:text-6xl font-teko uppercase font-black tracking-widest text-brand leading-none drop-shadow-lg">
              {settings.tournament_name}
            </div>
            <div className="text-2xl sm:text-4xl font-teko uppercase font-bold text-yellow-400 tracking-widest mt-1">
              WINNER WINNER CHICKEN DINNER
            </div>
          </div>

          <div className="text-right flex flex-col items-end">
            <div className={`flex items-center gap-3 text-sm sm:text-xl font-bold text-zinc-100 font-orbitron uppercase tracking-widest bg-red-950/60 border border-red-500/50 px-6 py-2 rounded-lg transition-opacity duration-500 ease-in-out shadow-[0_0_15px_rgba(220,38,38,0.5)] ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
              <span className="h-3 w-3 rounded-full bg-red-500 animate-ping" />
              {activeTab !== "overall" ? `MAP: ${activeMapName || "Erangel"}` : "OVERALL MATCHES"}
            </div>
          </div>
        </div>

        {/* Podium Layout for Single Winner */}
        <div className={`flex-1 flex items-end justify-center max-w-4xl mx-auto w-full transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`} key={`${activeTab}-${animTrigger}`}>
          {winner ? (
            <div className="w-full flex flex-col items-center justify-end relative animate-slide-in-row z-20">
              
              {/* Winner Celebration Elements */}
              <div className="absolute top-[-100px] left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.2)_0%,transparent_70%)] pointer-events-none animate-pulse" />
              
              <div className="flex flex-col items-center justify-center mb-8 transition-all duration-700 ease-out transform scale-125">
                <div className="relative mb-6">
                  <Crown className="absolute -top-16 left-1/2 -translate-x-1/2 h-20 w-20 text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.8)] animate-bounce" />
                  
                  <div className="relative rounded-full overflow-hidden border-[6px] bg-zinc-900 shadow-[0_0_50px_rgba(250,204,21,0.4)] flex items-center justify-center h-56 w-56 border-yellow-400">
                    {winner.team?.logo_url ? (
                      <Image src={winner.team.logo_url} alt={winner.team.team_name} fill sizes="224px" className="object-cover" />
                    ) : (
                      <span className="font-bold text-zinc-500 text-7xl">
                        {winner.team?.team_name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 rounded-full border-4 bg-zinc-950 flex items-center justify-center font-black font-orbitron shadow-2xl h-14 w-14 text-2xl border-yellow-400 text-yellow-400">
                    #1
                  </div>
                </div>
                
                <div className="font-teko uppercase font-bold tracking-widest text-center truncate max-w-2xl text-6xl text-white drop-shadow-2xl mt-4">
                  {winner.team?.team_name || "Unknown"}
                </div>
                
                <div className="font-orbitron font-black mt-2 text-4xl text-yellow-400 drop-shadow-lg bg-yellow-950/40 px-8 py-2 rounded-2xl border border-yellow-500/30">
                  {winner.totalPoints} <span className="text-xl font-bold text-yellow-500/70">PTS</span>
                </div>
              </div>

              {/* Massive Podium Block */}
              <div className="w-full rounded-t-3xl border-t-[6px] border-x-4 bg-gradient-to-b shadow-[0_-20px_60px_-15px_rgba(250,204,21,0.3)] flex flex-col items-center pt-12 h-[45vh] xl:h-[50vh] from-yellow-600/50 via-yellow-900/80 to-zinc-950 border-yellow-400/70 backdrop-blur-xl relative overflow-hidden">
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_0%,rgba(250,204,21,0.1)_100%)]" />
                
                <div className="text-[10rem] sm:text-[14rem] leading-none font-teko font-black opacity-30 bg-clip-text text-transparent bg-gradient-to-b from-white to-transparent mix-blend-overlay">
                  1
                </div>
                
                <div className="mt-auto mb-12 flex items-center justify-center gap-16 relative z-10 w-full px-12">
                  <div className="flex flex-col items-center bg-black/40 backdrop-blur-md border border-yellow-500/30 p-6 rounded-2xl w-48 shadow-xl">
                    <div className="text-sm font-mono text-yellow-400/80 uppercase tracking-widest mb-1">Total Finishes</div>
                    <div className="text-6xl font-black text-white font-teko">{winner.kills}</div>
                  </div>
                  
                  <div className="flex flex-col items-center bg-black/40 backdrop-blur-md border border-yellow-500/30 p-6 rounded-2xl w-48 shadow-xl">
                    <div className="text-sm font-mono text-yellow-400/80 uppercase tracking-widest mb-1">Placement</div>
                    <div className="text-6xl font-black text-white font-teko">{winner.placementPts}</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center justify-center h-full">
              <div className="text-center text-zinc-500 font-teko text-6xl tracking-widest animate-pulse">
                NO MATCH DATA AVAILABLE YET
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">Winner Overlay Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams. Use to override active tab.</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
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

        <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-850">
          {(["overall", "r1", "r2", "r3"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setIsRotating(false);
                setActiveTab(tab);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold font-orbitron text-[10px] uppercase tracking-wider transition-all ${
                activeTab === tab
                  ? "bg-brand text-white shadow-lg"
                  : "bg-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab === "overall" ? "Overall Winner" : `Round ${tab.slice(1)} Winner`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
