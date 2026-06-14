"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Settings } from "@/types";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Settings as SettingsIcon, Play, Pause } from "lucide-react";

interface MVPOverlayViewProps {
  players: any[];
  settings: Settings;
}

export function MVPOverlayView({ players, settings }: MVPOverlayViewProps) {
  const router = useRouter();

  // Set initial states based on database setting
  const initialRound = settings.active_round === "auto" ? "overall" : (settings.active_round as any || "overall");
  const [activeTab, setActiveTab] = useState<"overall" | "r1" | "r2" | "r3">(initialRound);
  const [isRotating, setIsRotating] = useState(settings.active_round === "auto");
  const [rotationSpeed, setRotationSpeed] = useState(8000); // 8 seconds per slide
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");
  const [isFadingOut, setIsFadingOut] = useState(false);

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

  // Determine MVP based on active round
  const getMVP = () => {
    let mvps = [...players].map((p) => ({
      ...p,
      kills: activeTab === "overall" ? p.total_kills : activeTab === "r1" ? p.r1_kills : activeTab === "r2" ? p.r2_kills : p.r3_kills
    })).sort((a, b) => b.kills - a.kills);
    
    // Check if max kills is 0 (no games played yet)
    if (mvps.length > 0 && mvps[0].kills === 0) return null;
    return mvps[0]; // Highest kills
  };

  const currentMVP = getMVP();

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
      {/* Background Vignette */}
      {settings.banner_url && theme !== "greenscreen" ? (
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-950/90 via-zinc-950/60 to-zinc-950/90 pointer-events-none z-0 backdrop-blur-sm" />
      ) : theme === "transparent" ? (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.1)_0%,transparent_70%)] pointer-events-none z-0" />
      ) : null}

      <div className="relative z-10 w-full max-w-[2400px] h-full mx-auto flex flex-col justify-between">
        
        {/* Top Banner */}
        <div className="flex items-center justify-between pb-6 mb-6">
          {/* Left: Brand/Skullbreaker Logo */}
          <div className="flex items-center gap-4 animate-logo-glow">
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-24 sm:h-40 w-auto drop-shadow-[0_0_15px_rgba(255,255,255,0.4)]"
              priority
            />
          </div>

          {/* Center: Title */}
          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-4xl sm:text-6xl font-teko uppercase font-black tracking-widest text-[#FFD700] leading-none drop-shadow-lg">
              {settings.tournament_name}
            </div>
          </div>

          {/* Right: Round Indicator */}
          <div className="text-right flex flex-col items-end">
            <div className={`flex items-center gap-3 text-sm sm:text-xl font-bold text-zinc-100 font-orbitron uppercase tracking-widest bg-red-950/60 border border-red-500/50 px-6 py-2 rounded-lg transition-opacity duration-500 ease-in-out shadow-[0_0_15px_rgba(220,38,38,0.5)] ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
              <span className="h-3 w-3 rounded-full bg-red-500 animate-ping" />
              {activeTab !== "overall" ? `MAP: ${activeMapName || "Erangel"}` : "OVERALL MATCHES"}
            </div>
          </div>
        </div>

        {/* Center: MVP Card Area */}
        <div className={`flex-1 flex items-center justify-center transition-opacity duration-500 ease-in-out ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}>
          {currentMVP ? (
            <div className="flex w-full max-w-6xl items-stretch h-[65vh] bg-[#022A2D]/80 backdrop-blur-xl border border-[#00E5FF]/40 rounded-3xl shadow-[0_0_50px_rgba(0,229,255,0.15)] overflow-hidden animate-slide-in-row">
              
              {/* Left Side: Stats and Info */}
              <div className="w-1/2 p-12 flex flex-col justify-center relative">
                {/* Decorative Background Element */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#00E5FF]/5 rounded-full blur-3xl" />
                
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-4">
                    <Trophy className="h-10 w-10 text-[#FFD700]" />
                    <h2 className="text-3xl font-orbitron font-bold text-[#00E5FF] tracking-widest uppercase">
                      Top Fragger
                    </h2>
                  </div>
                  
                  <div className="text-[5rem] xl:text-[7rem] font-teko font-black text-white leading-none tracking-wider mb-2 drop-shadow-lg">
                    {currentMVP.player_name}
                  </div>
                  
                  <div className="flex items-center gap-6 mt-8 mb-12 border-t border-[#00E5FF]/20 pt-8">
                    {currentMVP.team_logo ? (
                      <div className="relative h-24 w-24 rounded-2xl overflow-hidden bg-black/40 border border-zinc-700 p-2 shadow-lg">
                        <Image src={currentMVP.team_logo} alt={currentMVP.team_name} fill className="object-contain" sizes="96px" />
                      </div>
                    ) : (
                      <div className="h-24 w-24 rounded-2xl bg-black/40 flex items-center justify-center text-4xl font-bold text-zinc-500 border border-zinc-700 shadow-inner">
                        {currentMVP.team_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="text-4xl font-orbitron font-bold text-zinc-300">
                      {currentMVP.team_name}
                    </div>
                  </div>
                  
                  {/* Kills Metric */}
                  <div className="flex items-end gap-6 bg-[#FF4500]/10 border border-[#FF4500]/30 rounded-2xl p-6 w-fit shadow-[0_0_20px_rgba(255,69,0,0.15)]">
                    <div className="text-zinc-400 font-teko text-4xl uppercase tracking-widest mb-1">
                      Total Finishes
                    </div>
                    <div className="text-7xl font-orbitron font-black text-[#FFD700] leading-none">
                      {currentMVP.kills}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Player Graphic Placeholder */}
              <div className="w-1/2 bg-gradient-to-br from-[#00E5FF]/10 to-[#FF4500]/10 relative flex items-center justify-center border-l border-[#00E5FF]/20 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,215,0,0.1)_0%,transparent_70%)] pointer-events-none" />
                
                {/* Large Background Team Logo Watermark */}
                {currentMVP.team_logo && (
                  <div className="absolute inset-0 opacity-10 flex items-center justify-center scale-150 blur-sm pointer-events-none">
                    <img src={currentMVP.team_logo} alt="Watermark" className="w-full h-full object-contain grayscale" />
                  </div>
                )}
                
                {/* Generic Player Silhouette or Icon */}
                <div className="relative z-10 flex flex-col items-center justify-center text-zinc-800">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-64 h-64 opacity-50 drop-shadow-2xl text-brand">
                    <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
                  </svg>
                  <div className="mt-4 text-4xl font-teko text-brand/50 font-bold tracking-widest drop-shadow-md">
                    MVP
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-zinc-500 font-teko text-6xl tracking-widest animate-pulse">
              NO MATCH DATA AVAILABLE YET
            </div>
          )}
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">MVP Overlay Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams. Use to override active MVP tab.</div>
          </div>
        </div>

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

          {/* Theme Switcher */}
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
                setIsRotating(false);
                setActiveTab(tab);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold font-orbitron text-[10px] uppercase tracking-wider transition-all ${
                activeTab === tab
                  ? "bg-brand text-white shadow-lg"
                  : "bg-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab === "overall" ? "Overall MVP" : `Round ${tab.slice(1)} MVP`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
