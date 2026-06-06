"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LeaderboardEntry, Settings } from "@/types";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Medal, Sparkles, Flame, RefreshCw, Settings as SettingsIcon } from "lucide-react";

interface WinnersOverlayViewProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function WinnersOverlayView({ entries, settings }: WinnersOverlayViewProps) {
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
    // Disable scrolling
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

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
    };
  }, [theme]);

  // Static prize pool configuration (Scaled up heights for 2560x1600 viewport)
  const PRIZES = [
    {
      place: 1,
      title: "1st Place",
      amount: "₹200",
      badge: "CHAMPION",
      icon: Trophy,
      bgColor: "bg-gradient-to-b from-yellow-950/20 via-zinc-950/90 to-zinc-950/95",
      borderColor: "border-yellow-500/40",
      glowColor: "shadow-[0_0_40px_rgba(234,179,8,0.2)]",
      textColor: "text-yellow-400",
      accentBg: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
      animationClass: "animate-podium-rise-1",
      heightClass: "h-[860px]",
    },
    {
      place: 2,
      title: "2nd Place",
      amount: "₹100",
      badge: "RUNNER UP",
      icon: Trophy,
      bgColor: "bg-gradient-to-b from-zinc-800/10 via-zinc-950/90 to-zinc-950/95",
      borderColor: "border-zinc-400/30",
      glowColor: "shadow-[0_0_30px_rgba(255,255,255,0.06)]",
      textColor: "text-zinc-300",
      accentBg: "bg-zinc-400/10 text-zinc-300 border-zinc-400/20",
      animationClass: "animate-podium-rise-2",
      heightClass: "h-[760px]",
    },
    {
      place: 3,
      title: "3rd Place",
      amount: "₹50",
      badge: "3RD PLACE",
      icon: Medal,
      bgColor: "bg-gradient-to-b from-amber-900/10 via-zinc-950/90 to-zinc-950/95",
      borderColor: "border-amber-600/20",
      glowColor: "shadow-none",
      textColor: "text-amber-500",
      accentBg: "bg-amber-600/10 text-amber-500 border-amber-600/20",
      animationClass: "animate-podium-rise-3",
      heightClass: "h-[660px]",
    },
    {
      place: 4,
      title: "4th Place",
      amount: "Free Entry",
      badge: "NEXT TOURNEY",
      icon: Sparkles,
      bgColor: "bg-gradient-to-b from-red-950/10 via-zinc-950/90 to-zinc-950/95",
      borderColor: "border-red-900/20",
      glowColor: "shadow-none",
      textColor: "text-red-400",
      accentBg: "bg-red-950/30 text-red-400 border-red-900/20",
      animationClass: "animate-podium-rise-4",
      heightClass: "h-[560px]",
    },
  ];

  // Theme background styling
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

  // Re-trigger the podium animations by incrementing the key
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
            <div className="text-xl sm:text-3xl lg:text-4xl font-orbitron font-bold text-yellow-500 uppercase tracking-widest mt-3 flex items-center gap-3">
              <Sparkles className="h-7 w-7 text-yellow-500 animate-pulse" />
              Tournament Winners
              <Sparkles className="h-7 w-7 text-yellow-500 animate-pulse" />
            </div>
          </div>

          {/* Right Brand Indicator */}
          <div className="text-right flex flex-col items-end">
            <div className="flex items-center gap-4 text-base sm:text-lg font-bold text-zinc-300 font-orbitron uppercase tracking-widest bg-red-950/40 border border-red-900/30 px-5 py-2.5 rounded-xl">
              <span className="h-3.5 w-3.5 rounded-full bg-yellow-500 animate-ping" />
              PRIZE POOL CARD
            </div>
            <div className="text-sm font-mono text-zinc-500 tracking-widest mt-2 uppercase font-semibold">
              CHAMPIONS PODIUM
            </div>
          </div>
        </div>

        {/* Podium Columns Container */}
        <div 
          key={animTrigger}
          className="flex-1 flex items-end justify-center gap-10 max-w-[2000px] w-full mx-auto mb-8 px-6"
        >
          {PRIZES.map((prize, idx) => {
            const entry = entries[idx];
            const IconComponent = prize.icon;
            
            return (
              <div
                key={prize.place}
                className={`flex-1 ${prize.heightClass} rounded-[32px] border-2 ${prize.borderColor} ${prize.bgColor} ${prize.glowColor} ${prize.animationClass} p-10 flex flex-col justify-between relative overflow-hidden transition-all`}
              >
                {/* Background Rank Watermark (Larger) */}
                <div className="absolute -right-8 -top-8 text-[220px] font-teko font-black text-white/5 pointer-events-none select-none">
                  #{prize.place}
                </div>

                {/* Top Section of Card: Badge & Icon */}
                <div className="flex justify-between items-start">
                  <div className={`px-5 py-2 rounded-xl font-orbitron font-black text-sm border ${prize.accentBg}`}>
                    {prize.badge}
                  </div>
                  <IconComponent className={`h-10 w-10 ${prize.textColor}`} />
                </div>

                {/* Middle Section of Card: Team Branding & Stats */}
                <div className="flex-1 flex flex-col justify-center items-center text-center my-8">
                  {entry ? (
                    <>
                      {/* Team Logo (Enlarged) */}
                      {entry.team?.logo_url ? (
                        <img
                          src={entry.team.logo_url}
                          alt={entry.team.team_name}
                          className="h-28 w-28 rounded-full object-cover border-2 border-zinc-800 bg-zinc-900 shadow-xl mb-6"
                        />
                      ) : (
                        <div className="h-28 w-28 rounded-full bg-zinc-800 flex items-center justify-center text-3xl text-zinc-400 font-bold border-2 border-zinc-700 shadow-xl mb-6">
                          {entry.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                        </div>
                      )}

                      {/* Team Name */}
                      <div className="text-3xl sm:text-4xl font-sans font-black text-white tracking-wide uppercase leading-tight mb-4">
                        {entry.team?.team_name ?? "—"}
                      </div>

                      {/* Team Performance Subtitles */}
                      <div className="flex gap-6 font-mono text-zinc-400 text-base mt-2">
                        <div>KILLS: <span className="text-zinc-200 font-bold">{entry.total_kills}</span></div>
                        <div>POINTS: <span className={`${prize.textColor} font-black`}>{entry.total_points}</span></div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="h-28 w-28 rounded-full bg-zinc-900/50 border border-zinc-850 flex items-center justify-center text-zinc-750 mb-6 font-mono text-3xl font-bold">
                        ?
                      </div>
                      <div className="text-2xl font-sans font-bold text-zinc-650 tracking-wide uppercase italic">
                        To Be Determined
                      </div>
                      <div className="text-sm font-mono text-zinc-700 mt-2">
                        STANDINGS UNFINISHED
                      </div>
                    </>
                  )}
                </div>

                {/* Bottom Section of Card: Prize Indicator */}
                <div className="border-t border-zinc-900/60 pt-6 text-center">
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-widest mb-2">
                    Prize Reward
                  </div>
                  <div className={`text-6xl sm:text-7xl font-teko font-black uppercase tracking-wider ${prize.textColor}`}>
                    {prize.amount}
                  </div>
                </div>
              </div>
            );
          })}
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

      {/* STREAMER DOCK CONTROLS (Only visible on hover/focus - invisible on OBS livestream display) */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-4 w-4 text-brand animate-spin" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">OBS Winners Controller</div>
            <div className="text-[10px] text-zinc-500 font-mono">This dashboard will not show on streams (hidden unless hovered).</div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-4">
          {/* Re-play Button */}
          <button
            onClick={triggerEntrance}
            className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-lg font-bold font-orbitron uppercase tracking-wider flex items-center gap-2 transition-all shadow-md active:scale-95"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-Play Reveal Reveal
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
