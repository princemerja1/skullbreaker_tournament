"use client";

import { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Calendar, MapPin, CheckCircle2, Radio, Heart, Flame, Layers } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import { GameBadge } from "./game-badge";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

function getMapImage(mapName: string, game?: string): string {
  const norm = (mapName || "").toLowerCase().trim();

  if (norm.includes("erangel")) return "/logos/map/erangel.jpg";
  if (norm.includes("miramar")) return "/logos/map/miramar.jpg";
  if (norm.includes("rondo")) return "/logos/map/rondo.jpg";
  if (norm.includes("bermuda")) return "/logos/map/bermuda.webp";
  if (norm.includes("kalahari")) return "/logos/map/kalahari.webp";
  if (norm.includes("purgatory")) return "/logos/map/purgatory.webp";
  if (norm.includes("alpine")) return "/logos/map/Alpine.webp";
  if (norm.includes("nextera") || norm.includes("nexterra")) return "/logos/map/Nextera.webp";
  if (norm.includes("solara")) return "/logos/map/solara.webp";

  // High quality themed fallbacks for other maps
  if (norm.includes("sanhok")) return "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80";
  if (norm.includes("vikendi")) return "https://images.unsplash.com/photo-1517299321609-52687d1bc55a?auto=format&fit=crop&w=1200&q=80";
  if (norm.includes("ascent") || norm.includes("bind") || norm.includes("haven") || norm.includes("lotus") || norm.includes("sunset")) {
    return "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80";
  }

  // Default game fallback
  const normalizedGame = (game || "BGMI").toUpperCase();
  if (normalizedGame.includes("FREE FIRE") || normalizedGame.includes("FF")) {
    return "/logos/map/bermuda.webp";
  }
  return "/logos/map/erangel.jpg";
}

export function MapScheduleOverlay({
  data,
  round,
  bg = "transparent",
  overlayStyle = "modern",
}: {
  data: any;
  round: string;
  bg?: string;
  overlayStyle?: "modern" | "classic";
}) {
  const { tournament, matches = [], matchResults = [], teams = [] } = data;
  const containerRef = useRef<HTMLDivElement>(null);
  const isClassic = overlayStyle === "classic";

  // Filter, naturally sort, and format matches based on selected round
  const formattedMatches = useMemo(() => {
    let filtered = round === "Overall"
      ? [...matches]
      : round.startsWith("Overall - Day ")
      ? matches.filter((m: any) => (m.match_day || 1) === parseInt(round.replace("Overall - Day ", "")))
      : matches.filter((m: any) => m.round_name === round);

    // If no DB matches exist yet, generate clean default rotation based on tournament game
    if (!filtered || filtered.length === 0) {
      const defaultMaps = tournament?.game === "Free Fire"
        ? ["Bermuda", "Kalahari", "Purgatory", "Alpine", "Nexterra"]
        : tournament?.game === "Valorant"
        ? ["Ascent", "Bind", "Haven", "Lotus", "Sunset"]
        : ["Erangel", "Miramar", "Sanhok", "Vikendi", "Erangel"];

      filtered = defaultMaps.map((mapName, i) => ({
        id: `default-${i}`,
        round_name: `Match ${i + 1}`,
        map: mapName,
        status: i === 0 ? "completed" : i === 1 ? "ongoing" : "pending",
        match_day: 1,
      }));
    } else {
      // Natural sequential sorting: Match Day -> Created At -> Natural Round Name sort
      filtered.sort((a: any, b: any) => {
        const dayA = a.match_day || 1;
        const dayB = b.match_day || 1;
        if (dayA !== dayB) return dayA - dayB;

        if (a.created_at && b.created_at && a.created_at !== b.created_at) {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }

        const nameA = a.round_name || a.map || "";
        const nameB = b.round_name || b.map || "";
        return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: "base" });
      });
    }

    // Map winners for completed matches
    return filtered.map((m: any, idx: number) => {
      const resultsForMatch = matchResults.filter((mr: any) => mr.match_id === m.id);
      let winnerTeam = null;
      if (resultsForMatch.length > 0) {
        const topResult = resultsForMatch.sort((a: any, b: any) => b.total_points - a.total_points)[0];
        if (topResult) {
          winnerTeam = teams.find((t: any) => t.id === topResult.team_id) || { team_name: topResult.team_name, logo_url: topResult.logo_url };
        }
      }

      const rawMapName = m.map || m.map_name || m.round_name || `Match ${idx + 1}`;
      const mapImg = getMapImage(rawMapName, tournament?.game);

      return {
        ...m,
        matchNumber: idx + 1,
        mapName: rawMapName,
        mapImage: mapImg,
        winnerTeam,
      };
    });
  }, [matches, matchResults, teams, round, tournament]);

  // Group formatted matches by Day for multi-day support
  const dayGroups = useMemo(() => {
    const groupMap = new Map<number, any[]>();

    formattedMatches.forEach((m: any) => {
      const d = m.match_day || 1;
      if (!groupMap.has(d)) {
        groupMap.set(d, []);
      }
      groupMap.get(d)!.push(m);
    });

    const result: { day: number; matches: any[] }[] = [];
    Array.from(groupMap.keys())
      .sort((a, b) => a - b)
      .forEach((dayNum) => {
        result.push({
          day: dayNum,
          matches: groupMap.get(dayNum)!,
        });
      });

    return result;
  }, [formattedMatches]);

  const isMultiDayView = dayGroups.length > 1 && round === "Overall";
  const totalMatchesCount = formattedMatches.length;

  // Dynamic grid column and card size calculation based on match volume
  const gridConfig = useMemo(() => {
    if (totalMatchesCount <= 5) {
      return { cols: "grid-cols-5", cardHeight: "h-[440px]", titleSize: "text-5xl", headerPadding: "p-6", bodyPadding: "p-8" };
    } else if (totalMatchesCount <= 10) {
      return { cols: "grid-cols-5", cardHeight: "h-[340px]", titleSize: "text-4xl", headerPadding: "p-4", bodyPadding: "p-5" };
    } else {
      return { cols: "grid-cols-6", cardHeight: "h-[290px]", titleSize: "text-3xl", headerPadding: "p-3", bodyPadding: "p-4" };
    }
  }, [totalMatchesCount]);

  // GSAP entrance animation sequence
  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    gsap.set("[data-anim='fade-in']", { autoAlpha: 0 });
    gsap.set("[data-anim='title']", { autoAlpha: 0, yPercent: -40 });
    gsap.set("[data-anim='card']", { autoAlpha: 0, yPercent: 30, scale: 0.95 });
    gsap.set(".social-pill", { autoAlpha: 0, scale: 0.8, y: 20 });

    tl.to("[data-anim='fade-in']", { autoAlpha: 1, duration: 0.6 })
      .to("[data-anim='title']", { autoAlpha: 1, yPercent: 0, duration: 0.8, ease: "back.out(1.2)" }, "-=0.3")
      .to("[data-anim='card']", { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.5, stagger: 0.05 }, "-=0.4")
      .to(".social-pill", { autoAlpha: 1, scale: 1, y: 0, stagger: 0.08, duration: 0.5, ease: "back.out(1.4)" }, "-=0.3");

    // Ambient floating orbs animation
    gsap.to(".top-glow-orb", {
      xPercent: -10,
      yPercent: 12,
      duration: 9,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    gsap.to(".bottom-glow-orb", {
      xPercent: 10,
      yPercent: -12,
      duration: 10,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

  }, { scope: containerRef, dependencies: [formattedMatches, round] });

  return (
    <div ref={containerRef} className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col justify-between p-12 overflow-hidden bg-black text-white font-sans">
      <OverlayBackground type={bg} />

      {!isClassic && (
        <>
          {/* Glowing Ambient Background Orbs */}
          <div 
            className="top-glow-orb absolute -top-40 -right-40 w-[900px] h-[900px] rounded-full blur-[180px] opacity-40 mix-blend-screen pointer-events-none"
            style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
          />
          <div 
            className="bottom-glow-orb absolute -bottom-40 -left-40 w-[850px] h-[850px] rounded-full blur-[170px] opacity-45 mix-blend-screen pointer-events-none"
            style={{ background: `radial-gradient(circle, var(--theme-accent) 0%, transparent 70%)` }}
          />

          {/* Grid Pattern Backdrop */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        </>
      )}

      {/* Header Title Section */}
      <div className="relative z-10 w-full flex flex-col items-center pt-4">
        {!isClassic && (
          <div data-anim="fade-in" className="mb-3">
            <GameBadge game={tournament?.game} size="md" />
          </div>
        )}

        <h1 data-anim="title" className="font-oswald text-7xl md:text-[7.5rem] font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-zinc-400 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] leading-none mb-2">
          {isClassic ? "FULL MATCH SCHEDULE" : "TOURNAMENT MATCH ROTATION"}
        </h1>
        <div data-anim="title" className="text-2xl font-oswald tracking-[0.2em] uppercase mb-6 flex items-center gap-3" style={{ color: 'var(--theme-primary)', filter: 'drop-shadow(0 0 15px var(--theme-glow))' }}>
          <span>{round}</span>
          <span>•</span>
          <span>{tournament?.name || "Tournament Broadcast"}</span>
          {isMultiDayView && (
            <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-xs px-3 py-1 rounded-full font-bold">
              MULTI-DAY SCHEDULE ({dayGroups.length} DAYS)
            </span>
          )}
        </div>
      </div>

      {/* Main Sequential Match Rotation Cards Layout */}
      <div className="relative z-10 w-full max-w-[2450px] mx-auto my-auto px-4 flex flex-col gap-8 overflow-y-auto max-h-[1100px] custom-scrollbar">
        {isMultiDayView ? (
          // Multi-Day Grouped Layout
          dayGroups.map((group) => (
            <div key={`day-group-${group.day}`} className="flex flex-col gap-4 w-full">
              {/* Day Header Banner */}
              <div className="flex items-center gap-4 border-b border-white/15 pb-2">
                <div className="flex items-center gap-2 bg-[var(--theme-primary)] text-white font-oswald font-black text-2xl tracking-widest px-5 py-1.5 rounded-lg shadow-lg">
                  <Layers className="w-5 h-5" /> DAY {group.day}
                </div>
                <span className="text-zinc-400 font-oswald text-xl uppercase tracking-wider">
                  {group.matches.length} MATCHES SCHEDULED
                </span>
              </div>

              {/* Day Matches Grid */}
              <div className={`grid ${group.matches.length <= 5 ? "grid-cols-5" : "grid-cols-6"} gap-6`}>
                {group.matches.map((m, idx) => (
                  <MatchCard key={m.id || idx} m={m} tournament={tournament} isClassic={isClassic} cardHeight="h-[340px]" titleSize="text-4xl" />
                ))}
              </div>
            </div>
          ))
        ) : (
          // Standard Single-Day or All-Matches Grid Layout
          <div className={`grid ${gridConfig.cols} gap-6 w-full`}>
            {formattedMatches.map((m: any, idx: number) => (
              <MatchCard key={m.id || idx} m={m} tournament={tournament} isClassic={isClassic} cardHeight={gridConfig.cardHeight} titleSize={gridConfig.titleSize} />
            ))}
          </div>
        )}
      </div>

      {/* Footer Handles */}
      {!isClassic && (
        <div className="relative z-10 w-full flex flex-col items-center gap-3 mt-auto pt-4">
          <div className="flex items-center gap-3 text-zinc-500 font-extrabold uppercase tracking-widest text-xs">
            <Heart className="h-4 w-4 text-[var(--theme-primary)] fill-[var(--theme-primary)] animate-pulse" />
            <span>FOLLOW SKULLBREAKER TOURNAMENTS</span>
          </div>

          <div className="flex justify-center gap-6">
            <motion.a 
              href="https://www.instagram.com/skullbreakerrv"
              target="_blank"
              whileHover={{ scale: 1.05, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="social-pill flex items-center gap-3 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-5 py-2 rounded-xl transition-colors cursor-pointer text-xs font-bold shadow-lg"
            >
              <svg className="h-4 w-4 text-[#E1306C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              <span className="text-zinc-300">@skullbreakerrv</span>
            </motion.a>

            <motion.a 
              href="https://www.youtube.com/@5kullBreaker"
              target="_blank"
              whileHover={{ scale: 1.05, y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="social-pill flex items-center gap-3 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-5 py-2 rounded-xl transition-colors cursor-pointer text-xs font-bold shadow-lg"
            >
              <svg className="h-4 w-4 text-[#FF0000]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
              <span className="text-zinc-300">@5kullBreaker</span>
            </motion.a>
          </div>
        </div>
      )}
    </div>
  );
}

// Sub-component for individual Match Card
function MatchCard({
  m,
  tournament,
  isClassic,
  cardHeight = "h-[340px]",
  titleSize = "text-4xl",
}: {
  m: any;
  tournament: any;
  isClassic: boolean;
  cardHeight?: string;
  titleSize?: string;
}) {
  const isLive = m.status === "ongoing" || m.status === "live";
  const isCompleted = m.status === "completed" || m.status === "finished";

  return (
    <div
      data-anim="card"
      className={`flex flex-col rounded-3xl overflow-hidden backdrop-blur-2xl border transition-all duration-500 relative shadow-[0_20px_50px_rgba(0,0,0,0.85)] group ${cardHeight} ${
        isLive
          ? "bg-gradient-to-b from-red-950/90 via-[#0d0404]/95 to-black/95 border-red-500/90 shadow-[0_0_50px_rgba(239,68,68,0.5)] scale-[1.02]"
          : isCompleted
          ? "bg-[#080d11]/90 border-zinc-700/80"
          : "bg-zinc-950/80 border-zinc-800/80"
      }`}
    >
      {/* Card Background Map Wallpaper Image */}
      <img 
        src={m.mapImage} 
        alt={m.mapName} 
        className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:scale-110 transition-transform duration-700 pointer-events-none filter brightness-90 contrast-125" 
      />

      {/* Dark Gradient Overlay for Maximum Text Contrast */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/40 pointer-events-none" />

      {/* Accent Glow Top Border */}
      <div className={`h-1.5 w-full relative z-10 ${isLive ? "bg-gradient-to-r from-red-500 via-orange-500 to-red-500 animate-pulse" : isCompleted ? "bg-[var(--theme-primary)]" : "bg-zinc-700"}`} />

      {/* Card Header (Match Number & Status) */}
      <div className="p-4 flex items-center justify-between border-b border-white/15 bg-black/60 relative z-10 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="font-oswald font-black text-2xl tracking-wider text-white drop-shadow-md">
            MATCH {m.matchNumber.toString().padStart(2, "0")}
          </span>
          {m.match_day && (
            <span className="text-[10px] font-bold bg-white/10 text-zinc-300 px-2 py-0.5 rounded border border-white/10">
              DAY {m.match_day}
            </span>
          )}
        </div>

        {/* Status Badge */}
        {isLive ? (
          <span className="flex items-center gap-1.5 bg-red-600/90 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)] border border-red-400/50">
            <Radio className="w-3.5 h-3.5 animate-ping" /> LIVE
          </span>
        ) : isCompleted ? (
          <span className="flex items-center gap-1 bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full backdrop-blur-md">
            <CheckCircle2 className="w-3 h-3" /> FINISHED
          </span>
        ) : (
          <span className="flex items-center gap-1 bg-zinc-900/80 text-zinc-300 text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full border border-zinc-700/80 backdrop-blur-md">
            <Calendar className="w-3 h-3" /> UPCOMING
          </span>
        )}
      </div>

      {/* Map Info Body */}
      <div className="p-4 flex flex-col items-center justify-center relative z-10 flex-1 text-center">
        <MapPin className={`w-10 h-10 mb-2 relative z-10 drop-shadow-[0_0_15px_rgba(0,0,0,0.9)] ${isLive ? "text-red-500 animate-bounce" : "text-[var(--theme-primary)]"}`} />

        <h3 className={`font-oswald font-black uppercase tracking-wider text-white relative z-10 drop-shadow-[0_5px_15px_rgba(0,0,0,0.95)] ${titleSize}`}>
          {m.mapName}
        </h3>
        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300 mt-1 relative z-10 font-sans bg-black/60 px-2.5 py-0.5 rounded border border-white/10 backdrop-blur-md">
          {tournament?.game || "BGMI"} MAP
        </span>
      </div>

      {/* Card Footer (Winner or Match Status) */}
      <div className="p-4 border-t border-white/15 bg-black/80 relative z-10 mt-auto flex items-center justify-between backdrop-blur-md">
        {isCompleted && m.winnerTeam ? (
          <div className="flex items-center gap-3 w-full">
            <Trophy className="w-6 h-6 text-yellow-400 shrink-0 animate-pulse drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]" />
            <div className="flex items-center gap-2.5 truncate">
              {m.winnerTeam.logo_url ? (
                <img src={m.winnerTeam.logo_url} className="w-8 h-8 object-contain rounded-lg bg-black/80 p-0.5 border border-white/30 shadow-md" />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/20 flex items-center justify-center font-bold text-xs text-white">
                  {m.winnerTeam.team_name?.substring(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex flex-col truncate text-left">
                <span className="text-[9px] font-black uppercase text-yellow-400 tracking-widest">WINNER</span>
                <span className="font-oswald font-bold text-lg text-white truncate drop-shadow-md">{m.winnerTeam.team_name}</span>
              </div>
            </div>
          </div>
        ) : isLive ? (
          <div className="flex items-center justify-center gap-2 w-full text-red-400 font-oswald font-bold text-base tracking-widest uppercase">
            <Flame className="w-4 h-4 text-red-500 animate-pulse" /> IN PROGRESS
          </div>
        ) : (
          <div className="flex items-center justify-center w-full text-zinc-400 font-oswald font-bold text-base tracking-widest uppercase">
            SCHEDULED
          </div>
        )}
      </div>
    </div>
  );
}
