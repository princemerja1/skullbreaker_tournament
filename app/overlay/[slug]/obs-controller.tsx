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
import { createBrowserClient } from "@/lib/supabase/client";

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

  switch (type) {
    case "leaderboard":
      return <LeaderboardOverlay data={data} round={round} bg={bg} />;
    case "winners":
      return <WinnersOverlay data={data} round={round} bg={bg} />;
    case "top-fraggers":
      return <TopFraggersOverlay data={data} round={round} bg={bg} />;
    case "fullscreen":
      return <FullScreenOverlay data={data} round={round} bg={bg} />;
    case "countdown":
      return <CountdownOverlay data={data} round={round} bg={bg} />;
    case "in-game":
      return <InGameLeaderboard data={data} round={round} />;
    default:
      return <LeaderboardOverlay data={data} round={round} bg={bg} />;
  }
}
