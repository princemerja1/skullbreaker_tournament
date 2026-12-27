"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { createBrowserClient } from "@/lib/supabase/client";
import { computeTeamStandings } from "@/lib/standings";
import { Trophy, Radio, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

gsap.registerPlugin(Flip);

interface LivePointTableSectionProps {
  tournamentId: string;
  tournamentSlug: string;
  tournamentName: string;
  pointSystem: any;
  initialActiveMatch: {
    id: string;
    round_name: string;
    map_name: string;
    match_day?: number | null;
  };
  initialTeams: any[];
  initialMatches: any[];
  initialMatchResults: any[];
}

export function LivePointTableSection({
  tournamentId,
  tournamentSlug,
  tournamentName,
  pointSystem,
  initialActiveMatch,
  initialTeams,
  initialMatches,
  initialMatchResults,
}: LivePointTableSectionProps) {
  const [activeMatch, setActiveMatch] = useState<LivePointTableSectionProps["initialActiveMatch"] | null>(
    initialActiveMatch
  );
  const [teams, setTeams] = useState<any[]>(initialTeams);
  const [matches, setMatches] = useState<any[]>(initialMatches);
  const [matchResults, setMatchResults] = useState<any[]>(initialMatchResults);

  const tableBodyRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const supabase = useMemo(() => createBrowserClient(), []);

  const standings = useMemo(() => {
    return computeTeamStandings({
      teams,
      matches,
      matchResults,
      pointSystem,
      round: "Overall",
      excludeDisqualified: true,
    });
  }, [teams, matches, matchResults, pointSystem]);

  const refreshLiveStandings = useCallback(async () => {
    if (tableBodyRef.current) {
      flipStateRef.current = Flip.getState(tableBodyRef.current.querySelectorAll("[data-flip-id]"));
    }

    const [{ data: latestMatches }, { data: latestTeams }] = await Promise.all([
      supabase
        .from("tournament_matches")
        .select("id, round_name, map_name, status, match_day, stage_id, stage_group_id")
        .eq("tournament_id", tournamentId)
        .in("status", ["completed", "active"]),
      supabase
        .from("tournament_teams")
        .select("id, team_name, logo_url, room_slot, is_disqualified")
        .eq("tournament_id", tournamentId)
        .eq("payment_status", "verified"),
    ]);

    const currentActive = (latestMatches || []).find((m: any) => m.status === "active") || null;
    if (!currentActive) {
      setActiveMatch(null);
      return;
    }

    setActiveMatch(currentActive);
    setMatches(latestMatches || []);
    setTeams(latestTeams || []);

    const matchIds = (latestMatches || []).map((m: any) => m.id);
    if (matchIds.length > 0) {
      const { data: latestResults } = await supabase
        .from("match_results")
        .select("match_id, team_id, kills, placement, points, penalty_points, penalty_reason, is_winner")
        .in("match_id", matchIds);
      setMatchResults(latestResults || []);
    }
  }, [supabase, tournamentId]);

  // Animate row reordering with GSAP 3D Flip on every standings update
  useEffect(() => {
    if (!flipStateRef.current || !tableBodyRef.current) return;
    Flip.from(flipStateRef.current, {
      duration: 0.65,
      ease: "power3.inOut",
      stagger: 0.02,
      absolute: true,
      onEnter: (elements) =>
        gsap.fromTo(
          elements,
          { opacity: 0, rotateX: -25, y: 12 },
          { opacity: 1, rotateX: 0, y: 0, duration: 0.45, ease: "back.out(1.4)" }
        ),
    });
    flipStateRef.current = null;
  }, [standings]);

  useEffect(() => {
    const channel = supabase
      .channel(`home-live-point-table-${tournamentId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_results" },
        () => {
          refreshLiveStandings();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournament_matches",
          filter: `tournament_id=eq.${tournamentId}`,
        },
        () => {
          refreshLiveStandings();
        }
      )
      .on("broadcast", { event: "update_data" }, () => {
        refreshLiveStandings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, tournamentId, refreshLiveStandings]);

  // Render nothing when no match is currently ongoing
  if (!activeMatch) {
    return null;
  }

  return (
    <section className="py-16 px-4 border-b border-zinc-900/60 bg-zinc-950/40">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400 mb-2">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Live Match In Progress • {activeMatch.round_name}
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold uppercase tracking-wider text-white flex items-center gap-2.5">
              <Trophy className="h-6 w-6 text-brand" />
              {tournamentName} Live Point Table
            </h2>
          </div>

          <Link href={`/tournaments/${tournamentSlug}/leaderboard`}>
            <Button
              variant="outline"
              className="border-brand/40 bg-brand/10 text-white hover:bg-brand hover:text-white font-bold uppercase tracking-wider text-xs gap-2"
            >
              Full Point Table <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 overflow-hidden shadow-2xl">
          <div className="grid grid-cols-12 px-4 py-3 bg-zinc-900/80 border-b border-zinc-800 text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            <div className="col-span-2 sm:col-span-1">Rank</div>
            <div className="col-span-5 sm:col-span-5">Department / Team</div>
            <div className="col-span-1 text-center hidden sm:block">WWCD</div>
            <div className="col-span-2 text-center">Finishes</div>
            <div className="col-span-3 sm:col-span-3 text-right">Total Pts</div>
          </div>

          <div ref={tableBodyRef} className="divide-y divide-zinc-900/80 relative [perspective:900px]">
            {standings.map((team: any, idx: number) => (
              <div
                key={team.id}
                data-flip-id={`home-team-${team.id}`}
                className="grid grid-cols-12 items-center px-4 py-3 text-sm hover:bg-zinc-900/40 transition-colors"
              >
                <div className="col-span-2 sm:col-span-1 font-mono font-bold text-zinc-300">
                  #{idx + 1}
                </div>
                <div className="col-span-5 sm:col-span-5 font-bold text-white truncate pr-2 flex items-center gap-2">
                  {team.room_slot && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-brand/15 text-brand border border-brand/30 shrink-0">
                      S{team.room_slot}
                    </span>
                  )}
                  <span className="truncate">{team.team_name}</span>
                </div>
                <div className="col-span-1 text-center font-mono text-amber-400 hidden sm:block">
                  {team.wwcd || 0}
                </div>
                <div className="col-span-2 text-center font-mono text-zinc-300">
                  {team.total_kills || 0}
                </div>
                <div className="col-span-3 sm:col-span-3 text-right font-mono font-extrabold text-brand text-base">
                  {team.total_points || 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
