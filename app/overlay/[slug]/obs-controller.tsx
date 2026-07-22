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
  const lastRoundBroadcastTime = useRef<number>(0);

  useEffect(() => {
    let mounted = true;

    async function loadData(isInitial = false) {
      try {
        const result = await fetchOverlayData(slug);
        if (mounted && !result.error) {
          setData(result);
          // Override with DB state if present and not overridden by recent broadcast
          const dbRound = result.tournament?.point_system?.overlay_round;
          if (dbRound) {
            const timeSinceBroadcast = Date.now() - lastRoundBroadcastTime.current;
            if (isInitial || timeSinceBroadcast > 10000) {
              setRound(dbRound);
            }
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
