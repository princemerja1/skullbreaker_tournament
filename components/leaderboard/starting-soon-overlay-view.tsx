"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LeaderboardEntry, Settings } from "@/types";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";

interface StartingSoonOverlayViewProps {
  entries: LeaderboardEntry[];
  settings: Settings;
}

export function StartingSoonOverlayView({ entries, settings }: StartingSoonOverlayViewProps) {
  const router = useRouter();
  const [theme, setTheme] = useState<"transparent" | "greenscreen" | "carbon">("transparent");
  const [timeLeft, setTimeLeft] = useState("00:00");
  const [customTargetTime, setCustomTargetTime] = useState<number | null>(null);

  // Poll database settings every 10 seconds
  useEffect(() => {
    const pollInterval = setInterval(() => {
      router.refresh();
    }, 10000);
    return () => clearInterval(pollInterval);
  }, [router]);

  // Countdown Timer logic
  useEffect(() => {
    const updateTimer = () => {
      const targetDate = customTargetTime ?? new Date(settings.tournament_date).getTime();
      const now = new Date().getTime();
      const distance = targetDate - now;

      if (distance < 0) {
        setTimeLeft("00:00");
        return;
      }

      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
      const formattedSeconds = seconds < 10 ? `0${seconds}` : seconds;

      const hours = Math.floor(distance / (1000 * 60 * 60));
      if (hours > 0) {
        setTimeLeft(`${hours}:${formattedMinutes}:${formattedSeconds}`);
      } else {
        setTimeLeft(`${formattedMinutes}:${formattedSeconds}`);
      }
    };

    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);

    return () => clearInterval(timerInterval);
  }, [settings.tournament_date, customTargetTime]);

  // Handle transparency/themes for OBS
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
      {/* Background Dark Gradient for left side readability */}
      {settings.banner_url && theme !== "greenscreen" ? (
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent pointer-events-none z-0 backdrop-blur-[2px]" />
      ) : theme === "transparent" ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_left,rgba(0,0,0,0.4)_0%,transparent_70%)] pointer-events-none z-0" />
      ) : null}

      <div className="relative z-10 w-full max-w-[2400px] h-full mx-auto flex flex-col justify-between">
        {/* Top Header Section (Left Aligned) */}
        <div className="flex items-center gap-6 mt-4">
          <SkullbreakerLogo
            href={null}
            showWordmark={false}
            imageClassName="h-32 sm:h-48 w-auto drop-shadow-2xl"
            priority
          />
          <div className="h-28 w-[2px] bg-yellow-500/80"></div>
          <div className="flex flex-col justify-center">
            <div className="text-2xl sm:text-4xl font-teko uppercase font-semibold tracking-widest text-[#FFD700] leading-none mb-1">
              STARTING SOON
            </div>
            <div className="text-[7rem] sm:text-[10rem] font-teko font-bold text-white leading-none mt-[-10px] tracking-tight drop-shadow-lg">
              {timeLeft}
            </div>
          </div>
        </div>

        {/* Content Section (Left side focused) */}
        <div className="w-full lg:w-[65%] xl:w-[55%] flex flex-col mt-auto mb-8">

          {/* Ribbon Header */}
          <div className="flex items-center mb-6 w-full relative">
            {/* Left Star Decorator */}
            <div className="absolute -left-4 text-[#FF4500] text-3xl z-20 top-1/2 -translate-y-1/2 leading-none font-black drop-shadow-md">✦</div>

            {/* Yellow Block */}
            <div className="bg-[#FFD700] text-zinc-900 font-teko text-3xl sm:text-5xl uppercase font-bold px-8 py-2 w-1/2 text-center shadow-lg relative z-10">
              PLAYING TEAMS
            </div>

            {/* Cyan Block */}
            <div className="bg-[#00E5FF] text-zinc-900 font-teko text-3xl sm:text-5xl uppercase font-bold px-8 py-2 w-1/2 text-center shadow-lg relative z-10">
              LAST CHANCE
            </div>

            {/* Right Star Decorator */}
            <div className="absolute -right-4 text-[#FF4500] text-3xl z-20 top-1/2 -translate-y-1/2 leading-none font-black drop-shadow-md">✦</div>
          </div>

          {/* Teams Grid - 4 Columns */}
          <div className="grid grid-cols-4 gap-3 sm:gap-4 w-full">
            {entries.slice(0, 16).map((entry, index) => (
              <div
                key={entry.id}
                className="relative flex flex-col p-0 overflow-hidden shadow-2xl animate-slide-in-row bg-[#022F35]/90 backdrop-blur-md border-t border-x border-[#00E5FF]/20"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Image Container */}
                <div className="flex-1 flex items-center justify-center w-full p-3 sm:p-5 relative">
                  {entry.team?.logo_url ? (
                    <div className="relative w-full aspect-square">
                      <Image
                        src={entry.team.logo_url}
                        alt={entry.team.team_name}
                        fill
                        sizes="(max-width: 768px) 150px, 200px"
                        className="object-cover rounded-sm drop-shadow-[0_0_15px_rgba(255,255,255,0.15)]"
                        priority
                      />
                    </div>
                  ) : (
                    <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-black/40 flex items-center justify-center text-xl sm:text-3xl font-bold text-white/50 border border-white/10 shadow-inner">
                      {entry.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                    </div>
                  )}
                </div>

                {/* Team Name Banner - Orange Strip */}
                <div className="w-full bg-[#FF4500] text-white font-teko font-medium tracking-wider text-center py-1 sm:py-2 px-2 text-xl sm:text-3xl truncate relative shadow-[0_-2px_15px_rgba(255,69,0,0.4)]">
                  {/* Decorative Crosses in corners */}
                  <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 text-white/90 leading-none text-[10px] font-mono">+</div>
                  <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 text-white/90 leading-none text-[10px] font-mono">+</div>
                  <div className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 text-white/90 leading-none text-[10px] font-mono">+</div>
                  <div className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 text-white/90 leading-none text-[10px] font-mono">+</div>
                  <span className="drop-shadow-md">{entry.team?.team_name ?? "—"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-[2400px] mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded-full bg-yellow-500 animate-pulse" />
          <div>
            <div className="font-bold text-zinc-200 tracking-wider uppercase font-orbitron">Starting Soon Controls</div>
            <div className="text-[10px] text-zinc-500 font-mono">Use these controls in OBS (Interact) to set a quick timer, or rely on the DB setting.</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Quick Timers */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Set Timer:</span>
            {[2, 5, 10, 15].map((mins) => (
              <button
                key={mins}
                onClick={() => setCustomTargetTime(Date.now() + mins * 60000)}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${customTargetTime && Math.abs((customTargetTime - Date.now()) - mins * 60000) < 60000
                    ? "bg-yellow-500 text-zinc-950"
                    : "bg-zinc-850 text-zinc-400 hover:text-white hover:bg-zinc-700"
                  }`}
              >
                {mins}m
              </button>
            ))}
            <button
              onClick={() => setCustomTargetTime(null)}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${!customTargetTime ? "bg-brand text-white" : "bg-zinc-850 text-zinc-400 hover:text-white hover:bg-zinc-700"
                }`}
            >
              DB Date
            </button>
          </div>

          {/* Background Theme Switcher */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider font-mono">Backdrop:</span>
            {(["transparent", "greenscreen", "carbon"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider transition-colors ${theme === t
                    ? "bg-brand text-white"
                    : "bg-zinc-850 text-zinc-400 hover:text-white hover:bg-zinc-700"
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
