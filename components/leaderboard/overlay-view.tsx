"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LeaderboardEntry, Settings } from "@/types";
import { formatRank, getPlacementPoints } from "@/lib/utils";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Trophy, Medal, Play, Pause, Monitor, Tv, Eye, Layout, Settings as SettingsIcon } from "lucide-react";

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
      setActiveTab(targetRound as any);
      setAnimTrigger((t) => t + 1);
    }
  }, [settings.active_round]);

  // Auto-rotation timer
  useEffect(() => {
    if (!isRotating) return;

    const tabs: ("overall" | "r1" | "r2" | "r3")[] = ["overall", "r1", "r2", "r3"];
    const interval = setInterval(() => {
      setActiveTab((prev) => {
        const nextIndex = (tabs.indexOf(prev) + 1) % tabs.length;
        setAnimTrigger((t) => t + 1);
        return tabs[nextIndex];
      });
    }, rotationSpeed);

    return () => clearInterval(interval);
  }, [isRotating, rotationSpeed]);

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
        return b.kills - a.kills;
      });
  };

  // Theme styles classes
  const getThemeClass = () => {
    if (theme === "greenscreen") return "bg-[#00ff00]";
    if (theme === "carbon") return "bg-zinc-950 text-white";
    return "bg-black/40 backdrop-blur-md text-white";
  };

  const getOverlayCardClass = () => {
    if (theme === "greenscreen") return "bg-black/90 border border-zinc-800 text-white";
    return "bg-zinc-950/80 border border-zinc-800/80 text-white shadow-2xl backdrop-blur-md";
  };

  const getOverlayRowClass = (index: number) => {
    if (theme === "greenscreen") return "border-b border-zinc-900 bg-zinc-950/40";
    return `border-b border-zinc-900/60 hover:bg-zinc-900/20 ${
      index % 2 === 0 ? "bg-zinc-900/5" : "bg-zinc-950/10"
    }`;
  };

  const activeMapName =
    activeTab === "r1"
      ? settings.r1_map
      : activeTab === "r2"
      ? settings.r2_map
      : settings.r3_map;

  return (
    <div
      className={`min-h-screen w-full flex flex-col justify-between p-6 transition-colors duration-300 font-sans ${getThemeClass()}`}
    >
      {/* Top Banner overlay container */}
      <div className={`rounded-2xl p-5 flex items-center justify-between gap-6 relative z-10 ${getOverlayCardClass()}`}>
        {/* Left: Brand/Skullbreaker Logo */}
        <div className="flex items-center gap-4">
          <SkullbreakerLogo
            href={null}
            showWordmark
            imageClassName="h-10 sm:h-12 w-auto drop-shadow-[0_0_12px_rgba(220,38,38,0.4)]"
            priority
          />
        </div>

        {/* Center: Esports Stylized BGMI Logo & Tournament Name */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.4em] text-yellow-500 uppercase leading-none font-sans">
              BATTLEGROUNDS
            </span>
          </div>
          <div className="text-xl sm:text-3.5xl font-teko uppercase font-black tracking-wider text-white leading-none mt-1">
            MOBILE INDIA
          </div>
          <span className="text-[9px] sm:text-[11px] font-orbitron font-semibold text-zinc-500 uppercase tracking-widest mt-1">
            {settings.tournament_name}
          </span>
        </div>

        {/* Right: Active Tab Standings Status Indicator */}
        <div className="text-right flex flex-col items-end">
          <div className="inline-flex items-center gap-1.5 rounded bg-brand/10 border border-brand/40 px-3 py-1 text-xs font-bold text-brand-hover tracking-widest font-orbitron uppercase mb-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brand animate-ping" />
            LIVE OVERLAY
          </div>
          <div className="text-2xl sm:text-3.5xl font-teko font-bold uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-500 leading-none">
            {activeTab === "overall" ? "Overall Standings" : `Round ${activeTab.slice(1)} Standings`}
          </div>
          {activeTab !== "overall" && (
            <span className="text-[10px] sm:text-xs font-mono text-zinc-400 mt-1 uppercase tracking-widest font-semibold">
              Map: {activeMapName || "Erangel"}
            </span>
          )}
        </div>
      </div>

      {/* Main Table / Data Block */}
      <div className="flex-1 my-6 flex items-center justify-center relative z-10">
        <div className={`w-full max-w-6xl rounded-2xl overflow-hidden border border-zinc-800/80 shadow-2xl ${getOverlayCardClass()}`}>
          {activeTab === "overall" ? (
            <table className="w-full text-left text-sm" key={`overall-${animTrigger}`}>
              <thead className="border-b border-zinc-850 bg-zinc-900/50 font-teko uppercase tracking-wider text-zinc-400 text-lg">
                <tr>
                  <th className="px-5 py-4 text-brand font-bold text-center w-20">Rank</th>
                  <th className="px-5 py-4 font-bold">Team Name</th>
                  <th className="px-4 py-4 text-center border-l border-zinc-900/60 w-24">R1 Pts</th>
                  <th className="px-4 py-4 text-center border-l border-zinc-900/60 w-24">R2 Pts</th>
                  <th className="px-4 py-4 text-center border-l border-zinc-900/60 w-24">R3 Pts</th>
                  <th className="px-4 py-4 text-center border-l border-zinc-900/60 w-28">Total Kills</th>
                  <th className="px-4 py-4 text-brand text-right border-l border-zinc-900/60 w-32 pr-6">Total Points</th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm">
                {entries.slice(0, 16).map((entry, i) => {
                  const rank = entry.rank ?? i + 1;
                  const rankBadge =
                    rank === 1 ? (
                      <div className="flex items-center justify-center gap-1.5 text-yellow-500 font-bold">
                        <Trophy className="h-5 w-5" /> 1
                      </div>
                    ) : rank === 2 ? (
                      <div className="flex items-center justify-center gap-1.5 text-zinc-300 font-bold">
                        <Medal className="h-5 w-5" /> 2
                      </div>
                    ) : rank === 3 ? (
                      <div className="flex items-center justify-center gap-1.5 text-amber-600 font-bold">
                        <Medal className="h-5 w-5" /> 3
                      </div>
                    ) : (
                      <span className="text-zinc-500 font-bold text-base">#{rank}</span>
                    );

                  const r1Pts = entry.r1_rank > 0 ? entry.r1_kills + getPlacementPoints(entry.r1_rank) : 0;
                  const r2Pts = entry.r2_rank > 0 ? entry.r2_kills + getPlacementPoints(entry.r2_rank) : 0;
                  const r3Pts = entry.r3_rank > 0 ? entry.r3_kills + getPlacementPoints(entry.r3_rank) : 0;

                  return (
                    <tr
                      key={entry.id}
                      style={{ animationDelay: `${i * 30}ms` }}
                      className={`animate-slide-in-row opacity-0 ${getOverlayRowClass(i)}`}
                    >
                      <td className="px-5 py-3 text-center font-orbitron font-bold">
                        {rankBadge}
                      </td>
                      <td className="px-5 py-3 font-sans font-bold text-zinc-200">
                        <div className="flex items-center gap-3">
                          {entry.team?.logo_url ? (
                            <img
                              src={entry.team.logo_url}
                              alt={entry.team.team_name}
                              className="h-8 w-8 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 font-bold border border-zinc-700">
                              {entry.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                            </div>
                          )}
                          <div>
                            <span className="tracking-wide text-[15px]">{entry.team?.team_name ?? "—"}</span>
                            <span className="block text-[10px] text-zinc-500 font-mono font-normal">ID: {entry.team?.registration_id}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-center text-zinc-400 border-l border-zinc-900/40">{r1Pts}</td>
                      <td className="px-4 py-3 text-center text-zinc-400 border-l border-zinc-900/40">{r2Pts}</td>
                      <td className="px-4 py-3 text-center text-zinc-400 border-l border-zinc-900/40">{r3Pts}</td>

                      <td className="px-4 py-3 text-center text-zinc-300 font-bold border-l border-zinc-900/40 font-orbitron">{entry.total_kills}</td>
                      <td className={`px-4 py-3 font-orbitron font-bold text-right border-l border-zinc-900/40 text-[17px] pr-6 ${
                        rank === 1 ? "text-yellow-500 bg-yellow-500/[0.04]" : "text-brand bg-brand/[0.02]"
                      }`}>
                        {entry.total_points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm" key={`round-${activeTab}-${animTrigger}`}>
              <thead className="border-b border-zinc-850 bg-zinc-900/50 font-teko uppercase tracking-wider text-zinc-400 text-lg">
                <tr>
                  <th className="px-5 py-4 text-brand font-bold text-center w-20">Rank</th>
                  <th className="px-5 py-4 font-bold">Team Name</th>
                  <th className="px-5 py-4 text-center border-l border-zinc-900/60 w-32">Finish Rank</th>
                  <th className="px-5 py-4 text-center border-l border-zinc-900/60 w-32">Placement Pts</th>
                  <th className="px-5 py-4 text-center border-l border-zinc-900/60 w-32">Finish Kills</th>
                  <th className="px-5 py-4 text-brand text-right border-l border-zinc-900/60 w-36 pr-6">Round Points</th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm">
                {getRoundData(activeTab).slice(0, 16).map((row, i) => {
                  const rank = i + 1;
                  const rankBadge =
                    rank === 1 ? (
                      <div className="flex items-center justify-center gap-1.5 text-yellow-500 font-bold">
                        <Trophy className="h-5 w-5" /> 1
                      </div>
                    ) : rank === 2 ? (
                      <div className="flex items-center justify-center gap-1.5 text-zinc-300 font-bold">
                        <Medal className="h-5 w-5" /> 2
                      </div>
                    ) : rank === 3 ? (
                      <div className="flex items-center justify-center gap-1.5 text-amber-600 font-bold">
                        <Medal className="h-5 w-5" /> 3
                      </div>
                    ) : (
                      <span className="text-zinc-500 font-bold text-base">#{rank}</span>
                    );

                  return (
                    <tr
                      key={row.id}
                      style={{ animationDelay: `${i * 30}ms` }}
                      className={`animate-slide-in-row opacity-0 ${getOverlayRowClass(i)}`}
                    >
                      <td className="px-5 py-3 text-center font-orbitron font-bold">
                        {rankBadge}
                      </td>
                      <td className="px-5 py-3 font-sans font-bold text-zinc-200">
                        <div className="flex items-center gap-3">
                          {row.team?.logo_url ? (
                            <img
                              src={row.team.logo_url}
                              alt={row.team.team_name}
                              className="h-8 w-8 rounded-full object-cover border border-zinc-800 bg-zinc-900"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] text-zinc-400 font-bold border border-zinc-700">
                              {row.team?.team_name.slice(0, 2).toUpperCase() ?? "—"}
                            </div>
                          )}
                          <div>
                            <span className="tracking-wide text-[15px]">{row.team?.team_name ?? "—"}</span>
                            <span className="block text-[10px] text-zinc-500 font-mono font-normal">ID: {row.team?.registration_id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-center text-zinc-300 border-l border-zinc-900/40 font-semibold font-orbitron">
                        {row.rank > 0 ? formatRank(row.rank) : "—"}
                      </td>
                      <td className="px-5 py-3 text-center text-zinc-400 border-l border-zinc-900/40 font-orbitron">
                        {row.placementPts}
                      </td>
                      <td className="px-5 py-3 text-center text-zinc-400 border-l border-zinc-900/40 font-orbitron">
                        {row.kills}
                      </td>
                      <td className={`px-5 py-3 font-orbitron font-bold text-right border-l border-zinc-900/40 text-[17px] pr-6 ${
                        rank === 1 ? "text-yellow-500 bg-yellow-500/[0.04]" : "text-brand bg-brand/[0.02]"
                      }`}>
                        {row.roundPoints}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* STREAMER DOCK CONTROLS (Only visible on hover/focus - invisible on OBS livestream display) */}
      <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 bg-zinc-950/95 border border-zinc-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 max-w-6xl mx-auto w-full mt-4 text-xs select-none shadow-2xl relative z-20">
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
