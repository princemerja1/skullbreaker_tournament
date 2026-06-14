"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Settings } from "@/types";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Settings as SettingsIcon } from "lucide-react";

interface StreamEndingOverlayViewProps {
  settings: Settings;
}

export function StreamEndingOverlayView({ settings }: StreamEndingOverlayViewProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");

  // Poll database settings every 5 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      router.refresh();
    }, 5000);
    return () => clearInterval(pollInterval);
  }, [router]);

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

  const getThemeClass = () => {
    if (theme === "greenscreen") return "bg-[#00ff00]";
    if (theme === "carbon") return "bg-zinc-950 text-white";
    if (theme === "transparent" && settings.banner_url) return "text-white";
    return "bg-gradient-to-br from-zinc-950 via-black to-zinc-900 text-white";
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
        <div className="absolute inset-0 bg-gradient-to-t from-[#022A2D]/90 via-zinc-950/80 to-zinc-950/40 pointer-events-none z-0 backdrop-blur-md" />
      ) : theme === "transparent" ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(0,229,255,0.1)_0%,transparent_60%)] pointer-events-none z-0" />
      ) : null}

      {/* Cyber Grid Floor Effect */}
      {theme !== "greenscreen" && (
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,rgba(0,229,255,0.05)_1px,transparent_1px),linear-gradient(to_right,rgba(0,229,255,0.05)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:linear-gradient(to_top,white,transparent)] pointer-events-none z-0" />
      )}

      <div className="relative z-10 w-full max-w-[2400px] h-full mx-auto flex flex-col items-center justify-center">
        
        {/* Main Content */}
        <div className="flex flex-col items-center animate-slide-in-row">
          <div className="animate-logo-glow mb-12 relative">
            <div className="absolute inset-0 bg-[#00E5FF]/20 blur-[120px] rounded-full scale-150 pointer-events-none" />
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-48 sm:h-[350px] w-auto drop-shadow-[0_0_30px_rgba(0,229,255,0.4)] relative z-10"
              priority
            />
          </div>

          <div className="text-center relative">
            
            <h1 className="text-[6rem] sm:text-[9rem] font-teko uppercase font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-200 to-zinc-500 leading-none drop-shadow-2xl relative z-10 mb-4">
              STREAM ENDING
            </h1>
            
            <div className="flex items-center justify-center gap-6 mt-4 opacity-90">
              <div className="h-[2px] w-32 bg-gradient-to-r from-transparent via-[#FFD700] to-[#FFD700]" />
              <h2 className="text-3xl sm:text-5xl font-orbitron font-bold text-[#FFD700] tracking-[0.2em] uppercase drop-shadow-[0_0_10px_rgba(255,215,0,0.5)]">
                THANKS FOR WATCHING
              </h2>
              <div className="h-[2px] w-32 bg-gradient-to-l from-transparent via-[#FFD700] to-[#FFD700]" />
            </div>
            
            <p className="mt-8 text-2xl font-teko text-[#00E5FF] tracking-[0.5em] uppercase font-semibold">
              {settings.tournament_name}
            </p>
          </div>
        </div>

      </div>

      {/* STREAMER DOCK CONTROLS */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-auto text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">Stream Ending Overlay Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams.</div>
          </div>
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
    </div>
  );
}
