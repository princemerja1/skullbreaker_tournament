"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LeaderboardEntry, Settings } from "@/types";
import { getPlacementPoints, formatCurrency } from "@/lib/utils";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Settings as SettingsIcon, Play, Pause, Coins } from "lucide-react";

interface Top4OverlayViewProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function Top4OverlayView({ entries, settings }: Top4OverlayViewProps) {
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

  const getTop4 = () => {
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
    return sorted.slice(0, 4);
  };

  const top4 = getTop4();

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

  // Render Display Card
  const renderWinnerCard = (teamData: any, place: 1 | 2 | 3 | 4) => {
    if (!teamData) return <div className="flex-1" />;

    const isFirst = place === 1;
    
    // Assign configured prizes
    const prizeAmount = place === 1 ? settings.prize_1 : place === 2 ? settings.prize_2 : place === 3 ? settings.prize_3 : settings.prize_4;
    
    const heightClass = isFirst ? "h-[50vh]" : "h-[40vh]";
    const bgColors = place === 1 
      ? "from-yellow-600/40 to-yellow-950/80 border-yellow-500/50" 
      : place === 2 
      ? "from-zinc-400/30 to-zinc-800/80 border-zinc-400/50" 
      : place === 3
      ? "from-amber-700/30 to-amber-950/80 border-amber-700/50"
      : "from-[#00E5FF]/20 to-[#022A2D]/80 border-[#00E5FF]/50";
    
    const textColors = place === 1 ? "text-yellow-400" : place === 2 ? "text-zinc-300" : place === 3 ? "text-amber-600" : "text-[#00E5FF]";

    return (
      <div className={`flex-1 flex flex-col items-center justify-end relative animate-slide-in-row z-${isFirst ? '20' : '10'}`} style={{ animationDelay: `${place * 150}ms` }}>
        
        {/* Team Avatar & Info */}
        <div className={`flex flex-col items-center justify-center mb-6 transition-all duration-700 ease-out transform ${isFirst ? 'scale-110 -translate-y-4' : 'scale-100'}`}>
          <div className="relative mb-4">
            {isFirst && (
              <Trophy className="absolute -top-12 left-1/2 -translate-x-1/2 h-16 w-16 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.6)] animate-bounce" />
            )}
            <div className={`relative rounded-full overflow-hidden border-4 bg-zinc-900 shadow-[0_0_30px_rgba(0,0,0,0.5)] flex items-center justify-center ${place === 1 ? 'h-40 w-40 border-yellow-400' : 'h-28 w-28 border-zinc-600'}`}>
              {teamData.team?.logo_url ? (
                <Image src={teamData.team.logo_url} alt={teamData.team.team_name} fill sizes="160px" className="object-cover" />
              ) : (
                <span className={`font-bold text-zinc-500 ${isFirst ? 'text-5xl' : 'text-3xl'}`}>
                  {teamData.team?.team_name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className={`absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border-2 bg-zinc-950 flex items-center justify-center font-black font-orbitron shadow-lg ${place === 1 ? 'h-10 w-10 text-xl border-yellow-400 text-yellow-400' : 'h-8 w-8 text-sm border-zinc-600 text-zinc-300'}`}>
              #{place}
            </div>
          </div>
          <div className={`font-teko uppercase font-bold tracking-widest text-center truncate w-48 sm:w-64 ${isFirst ? 'text-4xl text-white drop-shadow-md' : 'text-2xl text-zinc-300'}`}>
            {teamData.team?.team_name || "Unknown"}
          </div>
          <div className={`font-orbitron font-black mt-1 ${isFirst ? 'text-3xl text-yellow-400' : 'text-xl text-brand'}`}>
            {teamData.totalPoints} <span className="text-sm font-bold text-zinc-400">PTS</span>
          </div>
        </div>

        {/* Prize Block */}
        <div className={`w-full max-w-[280px] rounded-t-2xl border-t-4 border-x-2 bg-gradient-to-b shadow-2xl flex flex-col items-center pt-8 ${heightClass} ${bgColors} backdrop-blur-md`}>
          <div className="text-5xl sm:text-7xl font-teko font-black opacity-20 bg-clip-text text-transparent bg-gradient-to-b from-white to-transparent">
            {place}
          </div>
          
          {prizeAmount ? (
            <div className="mt-4 flex flex-col items-center justify-center w-full px-4">
              <div className="bg-black/40 border border-white/10 rounded-xl p-4 w-full text-center shadow-inner flex flex-col items-center">
                <Coins className={`h-8 w-8 mb-2 ${textColors} drop-shadow-lg`} />
                <div className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1">Prize Won</div>
                <div className={`text-2xl sm:text-3xl font-black font-orbitron ${textColors} drop-shadow-md px-2`}>
                  {isNaN(Number(prizeAmount)) ? prizeAmount : formatCurrency(Number(prizeAmount))}
                </div>
              </div>
            </div>
          ) : (
             <div className="mt-8 text-sm text-white/30 font-mono uppercase tracking-widest">
               No Prize Set
             </div>
          )}
          
          <div className="mt-auto mb-6 flex flex-col items-center gap-1 opacity-70">
            <div className="text-xs font-mono text-white/80 uppercase tracking-widest">
              Finishes: <span className="font-bold text-white">{teamData.kills}</span>
            </div>
            <div className="text-xs font-mono text-white/80 uppercase tracking-widest">
              Position: <span className="font-bold text-white">{teamData.placementPts}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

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
            <div className="text-2xl sm:text-4xl font-teko uppercase font-bold text-white tracking-widest mt-1">
              TOP 4 WINNERS
            </div>
          </div>

          <div className="text-right flex flex-col items-end">
            <div className={`flex items-center gap-3 text-sm sm:text-xl font-bold text-zinc-100 font-orbitron uppercase tracking-widest bg-red-950/60 border border-red-500/50 px-6 py-2 rounded-lg transition-opacity duration-500 ease-in-out shadow-[0_0_15px_rgba(220,38,38,0.5)] ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
              <span className="h-3 w-3 rounded-full bg-red-500 animate-ping" />
              {activeTab !== "overall" ? `MAP: ${activeMapName || "Erangel"}` : "OVERALL MATCHES"}
            </div>
          </div>
        </div>

        {/* Podium Layout */}
        <div className={`flex-1 flex items-end justify-center max-w-[1400px] mx-auto w-full gap-4 transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`} key={`${activeTab}-${animTrigger}`}>
          {top4.length > 0 ? (
            <>
              {renderWinnerCard(top4[0], 1)}
              {renderWinnerCard(top4[1], 2)}
              {renderWinnerCard(top4[2], 3)}
              {renderWinnerCard(top4[3], 4)}
            </>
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
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">Top 4 Overlay Controller</div>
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
              {tab === "overall" ? "Overall Top 4" : `Round ${tab.slice(1)} Top 4`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
