"use client";

import { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { setOverlayRound } from "./overlay-actions";
import { createBrowserClient } from "@/lib/supabase/client";

export function OverlayLinks({ tournament }: { tournament: any }) {
  const [bg, setBg] = useState("transparent");
  const initialRound = tournament?.point_system?.overlay_round || "Overall";
  const [round, setRound] = useState(initialRound);
  const [isPending, startTransition] = useTransition();
  const t = tournament;
  const teamCount = t.tournament_teams?.[0]?.count || 0;
  // Width 450, Header 40px, padding 32px, each row 40px
  const inGameHeight = 40 + 32 + (teamCount > 0 ? teamCount * 40 : 16 * 40);

  const sortedMatches = useMemo(() => {
    if (!t.tournament_matches) return [];
    return [...t.tournament_matches].sort((a: any, b: any) => {
      const dayA = a.match_day || 1;
      const dayB = b.match_day || 1;
      if (dayA !== dayB) return dayA - dayB;
      if (a.created_at && b.created_at && a.created_at !== b.created_at) {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return a.round_name.localeCompare(b.round_name, undefined, { numeric: true, sensitivity: "base" });
    });
  }, [t.tournament_matches]);

  const handleRoundChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRound = e.target.value;
    setRound(newRound);
    
    // Broadcast immediately from client side with unique channel topic
    const supabase = createBrowserClient();
    const channelName = `overlay-updates-${Date.now()}`;
    const channel = supabase.channel(channelName);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'change_round',
          payload: { slug: t.slug, round: newRound }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        supabase.removeChannel(channel);
      }
    });

    startTransition(() => {
      setOverlayRound(t.slug, newRound);
    });
  };

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-xl flex flex-col">
      <h2 className="text-xl font-bold uppercase text-white mb-2">{t.name}</h2>
      <span className="text-xs text-brand uppercase tracking-widest mb-4 font-bold">{t.status}</span>
      
      <div className="mb-6 grid grid-cols-2 gap-4">
        <div className="bg-black/40 p-3 rounded border border-zinc-800">
          <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-2 block">Which Match / Round?</label>
          <select 
            value={round} 
            onChange={handleRoundChange}
            className="w-full bg-zinc-800 text-white text-sm p-2 rounded outline-none border border-zinc-700"
          >
            <option value="Overall">Overall Standings</option>
            {sortedMatches.map((m: any) => (
              <option key={m.id} value={m.round_name}>{m.round_name}</option>
            ))}
          </select>
        </div>

        <div className="bg-black/40 p-3 rounded border border-zinc-800">
          <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-2 block">Background Style</label>
          <select 
            value={bg} 
            onChange={(e) => setBg(e.target.value)}
            className="w-full bg-zinc-800 text-white text-sm p-2 rounded outline-none border border-zinc-700"
          >
            <option value="transparent">Transparent</option>
            <option value="blurred">Glassmorphism</option>
            <option value="animated">Animated (GSAP + Motion)</option>
          </select>
        </div>
      </div>

      <div className="mt-auto space-y-3">
        <Link href={`/overlay/${t.slug}?type=background`} className="block w-full text-center bg-purple-600/30 text-purple-300 border border-purple-500/50 hover:bg-purple-600/40 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors shadow-[0_0_15px_rgba(147,51,234,0.2)]">
          Animated BG Only Overlay (GSAP + Motion)
        </Link>
        <Link href={`/overlay/${t.slug}?type=leaderboard&bg=${bg}`} className="block w-full text-center bg-zinc-800 hover:bg-zinc-700 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Leaderboard Overlay
        </Link>
        <Link href={`/overlay/${t.slug}?type=top-fraggers&bg=${bg}`} className="block w-full text-center bg-zinc-800 hover:bg-zinc-700 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Top Fraggers Overlay
        </Link>
        <div className="flex flex-col gap-1">
          <Link href={`/overlay/${t.slug}?type=in-game&bg=${bg}`} className="block w-full text-center bg-zinc-800 hover:bg-zinc-700 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors border-l-4 border-brand">
            In-Game Right Side
          </Link>
          <span className="text-[10px] text-zinc-500 text-center font-mono">OBS: 480x{inGameHeight}</span>
        </div>
        <Link href={`/overlay/${t.slug}?type=winners&bg=${bg}`} className="block w-full text-center bg-brand/20 text-brand border border-brand/50 hover:bg-brand/30 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Winners Podium
        </Link>
        <Link href={`/overlay/${t.slug}?type=fullscreen&bg=${bg}`} className="block w-full text-center bg-zinc-700 hover:bg-zinc-600 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors mt-2">
          Full-Screen Intermission
        </Link>
        <Link href={`/overlay/${t.slug}?type=countdown&minutes=5&bg=${bg}`} className="block w-full text-center bg-zinc-700 hover:bg-zinc-600 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Countdown Timer
        </Link>
        <Link href={`/overlay/${t.slug}?type=stream-end&bg=${bg}`} className="block w-full text-center bg-brand/20 text-brand border border-brand/50 hover:bg-brand/30 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Stream End Overlay
        </Link>
        <Link href={`/overlay/${t.slug}?type=stream-start&bg=${bg}`} className="block w-full text-center bg-brand/20 text-brand border border-brand/50 hover:bg-brand/30 p-2 rounded text-sm font-bold uppercase tracking-wider transition-colors">
          Stream Start Overlay
        </Link>
      </div>
    </div>
  );
}
