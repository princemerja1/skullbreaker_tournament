"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Settings } from "@/types";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Swords, Sparkles, Flame, RefreshCw, Settings as SettingsIcon } from "lucide-react";

interface MVPOverlayViewProps {
  mvps: any[];
  settings: Settings;
}

export function MVPOverlayView({ mvps, settings }: MVPOverlayViewProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");
  const [animTrigger, setAnimTrigger] = useState(0);

  // Poll database every 5 seconds for updates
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

  const getOverlayCardClass = () => {
    if (theme === "greenscreen") return "bg-black/95 border border-zinc-800 text-white";
    return "bg-black/55 border border-red-950/40 text-white shadow-2xl backdrop-blur-md";
  };

  const triggerEntrance = () => {
    setAnimTrigger((t) => t + 1);
  };

  return (
    <div
      className={`fixed inset-0 w-screen h-screen flex flex-col justify-between p-12 transition-colors duration-300 overflow-hidden ${getThemeClass()}`}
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

      {/* Main Container Frame */}
      <div className={`flex-1 rounded-[40px] p-12 sm:p-14 border-2 flex flex-col justify-between relative z-10 w-full max-w-[2400px] h-full mx-auto overflow-hidden animate-border-pulse ${getOverlayCardClass()}`}>
        
        {/* Top Header Section (Enlarged) */}
        <div className="flex items-center justify-between border-b border-red-950/40 pb-8 mb-6">
          {/* Logo */}
          <div className="flex items-center gap-6 animate-logo-glow">
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-24 sm:h-32 w-auto"
              priority
            />
          </div>

          {/* Title */}
          <div className="flex flex-col items-center justify-center text-center">
            <div className="text-6xl sm:text-7xl lg:text-8xl font-teko uppercase font-black tracking-widest text-white leading-none">
              {settings.tournament_name}
            </div>
            <div className="text-xl sm:text-3xl lg:text-4xl font-orbitron font-bold text-brand uppercase tracking-widest mt-3 flex items-center gap-3">
              <Sparkles className="h-7 w-7 text-brand animate-pulse" />
              Tournament MVP
              <Sparkles className="h-7 w-7 text-brand animate-pulse" />
            </div>
          </div>

          {/* Right Brand Indicator */}
          <div className="text-right flex flex-col items-end">
            <div className="flex items-center gap-4 text-base sm:text-lg font-bold text-zinc-300 font-orbitron uppercase tracking-widest bg-red-950/40 border border-red-900/30 px-5 py-2.5 rounded-xl">
              <span className="h-3.5 w-3.5 rounded-full bg-brand animate-ping" />
              TOP FRAGGER
            </div>
            <div className="text-sm font-mono text-zinc-500 tracking-widest mt-2 uppercase font-semibold">
              HALL OF FAME
            </div>
          </div>
        </div>

        {/* Podium Columns Container for MVPs */}
        <div 
          key={animTrigger}
          className="flex-1 flex items-center justify-center gap-10 max-w-[2000px] w-full mx-auto mb-8 px-6 animate-podium-rise-4"
        >
          {mvps.length === 0 ? (
            <div className="text-4xl font-bold text-zinc-500 uppercase tracking-widest">
              No Kills Yet
            </div>
          ) : (
            mvps.map((mvp, idx) => (
              <div
                key={mvp.id}
                className={`max-w-[500px] flex-1 rounded-[32px] border-2 border-brand/40 bg-gradient-to-b from-red-950/20 via-zinc-950/90 to-zinc-950/95 shadow-[0_0_40px_rgba(220,38,38,0.2)] p-10 flex flex-col justify-between relative overflow-hidden transition-all h-[600px]`}
              >
                {/* Background MVP Watermark */}
                <div className="absolute -right-4 -top-8 text-[180px] font-teko font-black text-brand/5 pointer-events-none select-none">
                  MVP
                </div>

                {/* Top Section */}
                <div className="flex justify-between items-start">
                  <div className={`px-5 py-2 rounded-xl font-orbitron font-black text-sm border bg-brand/10 text-brand border-brand/20`}>
                    MOST KILLS
                  </div>
                  <Trophy className="h-10 w-10 text-brand" />
                </div>

                {/* Middle Section: Player & Team Branding */}
                <div className="flex-1 flex flex-col justify-center items-center text-center my-8">
                  {/* Team Logo (Enlarged) */}
                  {mvp.team_logo ? (
                    <img
                      src={mvp.team_logo}
                      alt={mvp.team_name}
                      className="h-32 w-32 rounded-full object-cover border-4 border-brand/50 bg-zinc-900 shadow-[0_0_20px_rgba(220,38,38,0.3)] mb-6"
                    />
                  ) : (
                    <div className="h-32 w-32 rounded-full bg-zinc-800 flex items-center justify-center text-4xl text-zinc-400 font-bold border-4 border-brand/50 shadow-[0_0_20px_rgba(220,38,38,0.3)] mb-6">
                      {mvp.team_name?.slice(0, 2).toUpperCase() ?? "—"}
                    </div>
                  )}

                  {/* Player Name */}
                  <div className="text-4xl sm:text-5xl font-sans font-black text-white tracking-wide uppercase leading-tight mb-2 drop-shadow-lg">
                    {mvp.player_name}
                  </div>

                  {/* Team Name */}
                  <div className="text-xl sm:text-2xl font-orbitron font-bold text-zinc-400 uppercase tracking-widest">
                    {mvp.team_name}
                  </div>
                </div>

                {/* Bottom Section: Kill Count */}
                <div className="border-t border-brand/20 pt-6 flex flex-col items-center justify-center text-center">
                  <div className="flex items-center gap-4 bg-zinc-950/80 px-8 py-4 rounded-2xl border border-brand/30 shadow-inner">
                    <Swords className="h-10 w-10 text-brand" />
                    <div className={`text-6xl sm:text-7xl font-teko font-black uppercase tracking-wider text-brand`}>
                      {mvp.total_kills}
                    </div>
                    <div className="text-xl font-orbitron font-bold text-zinc-400 uppercase tracking-widest mt-2">
                      KILLS
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Branding Strip */}
        <div className="pt-4 border-t border-red-950/30 flex items-center justify-between text-xs sm:text-sm text-zinc-500 font-mono">
          <div>ORGANIZED BY: SKULLBREAKER ESPORTS</div>
          <div className="flex items-center gap-2 text-zinc-400 font-semibold">
            <Flame className="h-4 w-4 text-red-600 animate-pulse" />
            COMPETITIVE BGMI CHAMPIONS CORNER
          </div>
          <div>TWITCH / YOUTUBE STREAM ENGINE</div>
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">OBS MVP Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams (hidden unless hovered).</div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-4">
          <button
            onClick={triggerEntrance}
            className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-lg font-bold font-orbitron uppercase tracking-wider flex items-center gap-2 transition-all shadow-md active:scale-95"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-Play Reveal
          </button>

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
      </div>
    </div>
  );
}
