"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { fetchOverlayData } from "../overlay-actions";
import { LeaderboardOverlay } from "./leaderboard-overlay";
import { WinnersOverlay } from "./winners-overlay";
import { TopFraggersOverlay } from "./top-fraggers-overlay";
import { FullScreenOverlay } from "./fullscreen-overlay";
import { CountdownOverlay } from "./countdown-overlay";
import { InGameLeaderboard } from "./in-game-leaderboard";
import { StreamEndOverlay } from "./stream-end-overlay";
import { StreamStartOverlay } from "./stream-start-overlay";
import { MapScheduleOverlay } from "./map-schedule-overlay";
import { AnimatedBgOverlay } from "./animated-bg-overlay";
import { PointsUpdatingOverlay } from "./points-updating-overlay";
import { TeamEliminationBanner } from "./team-elimination-banner";
import { createBrowserClient } from "@/lib/supabase/client";
import { getTheme } from "../overlay-themes";

export function ObsController({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const explicitType = searchParams.get("type");
  const rawType = explicitType || "leaderboard";
  const urlRound = searchParams.get("round");
  const stageId = searchParams.get("stageId") || searchParams.get("stage_id") || undefined;
  const groupId = searchParams.get("groupId") || searchParams.get("group_id") || undefined;
  const minutes = searchParams.get("minutes") || "5";
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(urlRound || "Overall");
  const lastRoundBroadcastTime = useRef<number>(0);

  const [broadcastElimination, setBroadcastElimination] = useState<any>(null);
  const [liveElimPos, setLiveElimPos] = useState<string | null>(null);
  const [liveElimDuration, setLiveElimDuration] = useState<number | null>(null);

  // Ensure transparent OBS canvas on both /overlay/[slug] and /o/[orgSlug]/overlay/[slug]
  useEffect(() => {
    document.body.className =
      "bg-transparent text-white overflow-hidden font-sans antialiased m-0 p-0";
    document.documentElement.style.background = "transparent";
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.body.style.background = "transparent";
    document.body.style.margin = "0";
    document.body.style.padding = "0";

    const gridEl = document.querySelector(".grid-pattern") as HTMLElement | null;
    if (gridEl) gridEl.style.display = "none";
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadData(isInitial = false) {
      try {
        const result = await fetchOverlayData(slug, undefined, stageId, groupId);
        if (mounted && !result.error) {
          setData(result);
          const dbRound = result.tournament?.point_system?.overlay_round;
          if (!urlRound && dbRound) {
            setRound(dbRound);
          }
        }
      } catch (err) {
        console.error("Failed to fetch overlay data:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData(true);

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_results' }, () => {
        console.log("Realtime update: match_results changed");
        loadData(false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_player_results' }, () => {
        console.log("Realtime update: match_player_results changed");
        loadData(false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => {
        loadData(false);
      })
      .on('broadcast', { event: 'update_data' }, (payload) => {
        console.log("Broadcast received from admin panel! Updating data...");
        loadData(false);
      })
      .on('broadcast', { event: 'overlay-update' }, () => {
        loadData(false);
      })
      .on('broadcast', { event: 'team_eliminated' }, (payload: any) => {
        console.log("🚨 Broadcast received: team_eliminated!", payload);
        const eventData = payload.payload || payload;
        if (eventData && (eventData.teamId || eventData.teamName)) {
          setBroadcastElimination({ ...eventData, timestamp: Date.now() });
        }
      })
      .on('broadcast', { event: 'change_elim_config' }, (payload: any) => {
        console.log("🚨 Broadcast received: change_elim_config!", payload);
        const configData = payload.payload || payload;
        if (configData.position) setLiveElimPos(configData.position);
        if (configData.duration) setLiveElimDuration(configData.duration);
      })
      .on('broadcast', { event: 'change_round' }, (payload: any) => {
        const payloadSlug = payload.payload?.slug || payload.slug;
        const payloadRound = payload.payload?.round || payload.round;
        if (payloadSlug === slug && payloadRound) {
          console.log("Received round change broadcast:", payloadRound);
          lastRoundBroadcastTime.current = Date.now();
          setRound(payloadRound);
        }
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [slug, stageId, groupId, urlRound]);

  // -------------------------------------------------------------
  // AUTO-CYCLING / ROTATION ENGINE (URL Params & DB Config)
  // -------------------------------------------------------------
  const dbCycleConfig = data?.tournament?.point_system?.auto_cycle || {};
  
  // URL Param override or DB configured mode ("off" | "rounds" | "screens" | "selected_round_cycle" | "mode_c")
  const urlMode = searchParams.get("mode") || (searchParams.get("cycle_rounds") === "true" ? "rounds" : searchParams.get("cycle_types") === "true" ? "screens" : searchParams.get("cycle_master") === "true" ? "mode_c" : null);
  const activeCycleMode = urlMode || dbCycleConfig.mode || "off";
  
  const intervalParam = parseInt(searchParams.get("interval") || "8") * 1000;
  const cycleInterval = intervalParam || (dbCycleConfig.interval ? dbCycleConfig.interval * 1000 : 8000);

  // Available rounds sequence for cycling (Mode A)
  const availableRounds = useMemo(() => {
    if (!data?.matches || data.matches.length === 0) return ["Overall"];
    
    const roundSet = new Set<string>();
    const matches = data.matches;

    // Check if multi-day
    const days = Array.from(new Set(matches.map((m: any) => m.match_day || 1))).sort((a: any, b: any) => a - b);
    if (days.length > 1) {
      days.forEach(d => roundSet.add(`Overall - Day ${d}`));
    }

    // Add individual matches in sequential order
    const sortedMatches = [...matches].sort((a: any, b: any) => {
      const dayA = a.match_day || 1;
      const dayB = b.match_day || 1;
      if (dayA !== dayB) return dayA - dayB;
      return (a.round_name || "").localeCompare(b.round_name || "", undefined, { numeric: true, sensitivity: "base" });
    });

    sortedMatches.forEach((m: any) => {
      if (m.round_name) roundSet.add(m.round_name);
    });

    roundSet.add("Overall");
    return Array.from(roundSet);
  }, [data]);

  // Available overlay screen types sequence for cycling
  const availableTypes = useMemo(() => {
    if (activeCycleMode === "mode_c" || activeCycleMode === "selected_round_cycle") {
      // MODE C Requirement: ONLY cycle Leaderboard, MVP (top-fraggers), and Winner for selected round!
      return ["leaderboard", "top-fraggers", "winners"];
    }

    if (activeCycleMode === "screens") {
      // MODE B: Cycle all major overlay screens for selected round
      return ["leaderboard", "top-fraggers", "winners", "map-schedule"];
    }

    const customTypesStr = searchParams.get("types");
    if (customTypesStr) {
      return customTypesStr.split(",").map(t => t.trim()).filter(Boolean);
    }
    return ["leaderboard", "top-fraggers", "winners", "map-schedule"];
  }, [searchParams, activeCycleMode]);

  // Cycle state indices
  const [cycleRoundIdx, setCycleRoundIdx] = useState(0);
  const [cycleTypeIdx, setCycleTypeIdx] = useState(0);

  // Auto-cycle timer effect
  useEffect(() => {
    if (activeCycleMode === "off") return;

    const timer = setInterval(() => {
      if (activeCycleMode === "rounds") {
        // Mode A: Cycle rounds for current fixed type
        setCycleRoundIdx((prev) => (prev + 1) % availableRounds.length);
      } else if (activeCycleMode === "screens" || activeCycleMode === "mode_c" || activeCycleMode === "selected_round_cycle") {
        // Mode B & Mode C: Cycle screens for current SELECTED round
        setCycleTypeIdx((prev) => (prev + 1) % availableTypes.length);
      }
    }, cycleInterval);

    return () => clearInterval(timer);
  }, [activeCycleMode, cycleInterval, availableRounds, availableTypes]);

  if (loading) return null; // No loading state for OBS to keep it clean
  if (!data) return null;

  // Active Type & Active Round resolution based on Mode
  let activeType = rawType;
  let activeRound = round;

  // Auto-cycling only overrides when no explicit screen type parameter is provided (i.e. Master URL)
  if (!explicitType || explicitType === "master") {
    if (activeCycleMode === "rounds") {
      activeRound = availableRounds[cycleRoundIdx];
    } else if (activeCycleMode === "screens" || activeCycleMode === "mode_c" || activeCycleMode === "selected_round_cycle") {
      activeType = availableTypes[cycleTypeIdx];
    }
  }

  const urlBg = searchParams.get("bg");
  const dbOverlayBackgrounds = data?.tournament?.point_system?.overlay_backgrounds || {};
  const dbGlobalBg = data?.tournament?.point_system?.overlay_bg || "transparent";
  const bg = urlBg || dbOverlayBackgrounds[activeType] || dbGlobalBg || "transparent";

  const orgPrimaryColor = data.tournament?.organizations?.primary_color;
  const themeName = searchParams.get("theme") || data.tournament?.point_system?.overlay_theme || orgPrimaryColor || "red";
  const themeColors = getTheme(themeName);

  const urlStyle = searchParams.get("style") as "modern" | "classic" | null;
  const dbOverlayStyles = data?.tournament?.point_system?.overlay_styles || {};
  const dbGlobalStyle = data?.tournament?.point_system?.overlay_style as "modern" | "classic" | null;

  const activeStyle: "modern" | "classic" = urlStyle || dbOverlayStyles[activeType] || dbGlobalStyle || "modern";

  const containerStyle = {
    '--theme-primary': themeColors.primary,
    '--theme-accent': themeColors.accent,
    '--theme-glow': themeColors.glow,
    '--theme-glow-light': themeColors.glowLight,
    '--theme-bg-radial': themeColors.bgRadial,
    '--theme-bg-opacity': themeColors.bgOpacity,
    '--theme-ingame-header': themeColors.inGameHeader,
  } as React.CSSProperties;

  const elimDurationParam = searchParams.get("elim_duration") || searchParams.get("duration");
  const elimDuration = liveElimDuration || (elimDurationParam ? parseFloat(elimDurationParam) : (data?.tournament?.point_system?.elimination_duration || 5));
  const elimPosParam = searchParams.get("elim_pos") || searchParams.get("elim_dir") || searchParams.get("pos");
  const elimPos = liveElimPos || elimPosParam || data?.tournament?.point_system?.elimination_position || "center";

  let content;
  switch (activeType) {
    case "leaderboard":
      content = <LeaderboardOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "winners":
      content = <WinnersOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "top-fraggers":
      content = <TopFraggersOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "fullscreen":
      content = <FullScreenOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "countdown":
      content = (
        <CountdownOverlay
          data={data}
          round={activeRound}
          bg={bg}
          overlayStyle={activeStyle}
          fallbackMinutes={Math.max(0, parseFloat(minutes) || 5)}
        />
      );
      break;
    case "in-game":
      content = <InGameLeaderboard data={data} round={activeRound} overlayStyle={activeStyle} />;
      break;
    case "stream-end":
      content = <StreamEndOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "stream-start":
      content = <StreamStartOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "map-schedule":
    case "schedule":
      content = <MapScheduleOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "points-updating":
    case "updating":
      content = <PointsUpdatingOverlay data={data} bg={bg} overlayStyle={activeStyle} />;
      break;
    case "team-elimination":
    case "elimination":
      content = (
        <div className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] overflow-hidden bg-transparent">
          <TeamEliminationBanner 
            teams={data.teams}
            players={data.players}
            pointSystem={data.tournament?.point_system}
            matchResults={data.matchResults}
            eliminationDuration={elimDuration}
            eliminationPosition={elimPos}
            broadcastElimination={broadcastElimination}
          />
        </div>
      );
      break;
    case "background":
    case "animated-bg":
    case "bg":
    case "animated-background":
      content = <AnimatedBgOverlay bg={bg} />;
      break;
    default:
      content = <LeaderboardOverlay data={data} round={activeRound} bg={bg} overlayStyle={activeStyle} />;
  }

  const isSidebar = activeType === "in-game";

  return (
    <div 
      style={containerStyle} 
      className={
        isSidebar
          ? "w-auto h-full relative"
          : "w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] overflow-hidden relative select-none m-0 p-0 border-0"
      }
    >
      {content}
      <div className="pointer-events-none fixed top-5 right-6 z-50 flex items-center gap-2.5 rounded-full bg-black/75 border border-white/15 px-4 py-1.5 backdrop-blur-md shadow-xl">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-300 font-mono">
          By SkullBreakers
        </span>
        <img
          src="/SB.webp"
          alt="SkullBreakers"
          className="h-6 w-6 object-contain rounded"
        />
      </div>
    </div>
  );
}
