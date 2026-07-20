"use client";

import { useEffect, useState, useMemo } from "react";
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
import { createBrowserClient } from "@/lib/supabase/client";
import { getTheme } from "../overlay-themes";

export function ObsController({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const type = searchParams.get("type") || "leaderboard";
  const urlRound = searchParams.get("round");
  const minutes = searchParams.get("minutes") || "5";
  const bg = searchParams.get("bg") || "transparent";
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [round, setRound] = useState(urlRound || "Overall");

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const result = await fetchOverlayData(slug);
        if (mounted && !result.error) {
          setData(result);
          // Override with DB state if present, otherwise use URL or default
          if (result.tournament?.point_system?.overlay_round) {
            setRound(result.tournament.point_system.overlay_round);
          }
        }
      } catch (err) {
        console.error("Failed to fetch overlay data:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_results' }, () => {
        console.log("Realtime update: match_results changed");
        loadData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_player_results' }, () => {
        console.log("Realtime update: match_player_results changed");
        loadData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tournaments' }, () => {
        loadData();
      })
      .on('broadcast', { event: 'update_data' }, (payload) => {
        console.log("Broadcast received from admin panel! Updating data...");
        loadData();
      })
      .on('broadcast', { event: 'change_round' }, (payload: any) => {
        if (payload.payload?.slug === slug && payload.payload?.round) {
          console.log("Received round change broadcast:", payload.payload.round);
          setRound(payload.payload.round);
        }
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [slug]);

  if (loading) return null; // No loading state for OBS to keep it clean
  if (!data) return null;

  const themeName = searchParams.get("theme") || data.tournament?.point_system?.overlay_theme || "red";
  const themeColors = getTheme(themeName);

  const containerStyle = {
    '--theme-primary': themeColors.primary,
    '--theme-accent': themeColors.accent,
    '--theme-glow': themeColors.glow,
    '--theme-glow-light': themeColors.glowLight,
    '--theme-bg-radial': themeColors.bgRadial,
    '--theme-bg-opacity': themeColors.bgOpacity,
    '--theme-ingame-header': themeColors.inGameHeader,
  } as React.CSSProperties;

  let content;
  switch (type) {
    case "leaderboard":
      content = <LeaderboardOverlay data={data} round={round} bg={bg} />;
      break;
    case "winners":
      content = <WinnersOverlay data={data} round={round} bg={bg} />;
      break;
    case "top-fraggers":
      content = <TopFraggersOverlay data={data} round={round} bg={bg} />;
      break;
    case "fullscreen":
      content = <FullScreenOverlay data={data} round={round} bg={bg} />;
      break;
    case "countdown":
      content = <CountdownOverlay data={data} round={round} bg={bg} />;
      break;
    case "in-game":
      content = <InGameLeaderboard data={data} round={round} />;
      break;
    case "stream-end":
      content = <StreamEndOverlay data={data} round={round} bg={bg} />;
      break;
    case "stream-start":
      content = <StreamStartOverlay data={data} round={round} bg={bg} />;
      break;
    default:
      content = <LeaderboardOverlay data={data} round={round} bg={bg} />;
  }

  return (
    <div style={containerStyle} className="w-full h-full relative">
      {content}
    </div>
  );
}
