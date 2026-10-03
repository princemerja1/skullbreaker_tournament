"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Trophy,
  Layers,
  ChevronRight,
  Sparkles,
  Users,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Flame,
  ArrowRight,
  Maximize2,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface TournamentBracketViewProps {
  stages: any[];
  tournamentName?: string;
  game?: string;
  tournamentSlug?: string;
}

export function TournamentBracketView({
  stages = [],
  tournamentName,
  game,
  tournamentSlug,
}: TournamentBracketViewProps) {
  if (!stages || stages.length === 0) return null;

  return (
    <section className="relative overflow-hidden font-sans my-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/30 text-brand text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Bracket & Qualifier Tree
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-widest flex items-center gap-3">
            <Layers className="h-7 w-7 text-brand" /> Tournament Bracket
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Follow the road to the championship. Click any group node to view full rosters, qualifying cutoffs, and standings.
          </p>
        </div>
      </div>

      {/* Bracket Tree Flow Canvas */}
      <div className="relative rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-6 md:p-8 backdrop-blur-xl overflow-x-auto shadow-2xl">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:24px_24px] opacity-25 pointer-events-none" />

        <div className="relative z-10 flex items-stretch gap-6 md:gap-12 min-w-max pb-4">
          {stages.map((stage: any, sIdx: number) => {
            const isLastStage = sIdx === stages.length - 1;
            const groups = stage.stage_groups || [];
            const isCompleted = stage.status === "completed";
            const isOngoing = stage.status === "ongoing";

            return (
              <div key={stage.id} className="flex items-stretch gap-6 md:gap-12">
                {/* Stage Column */}
                <div className={`flex flex-col w-[260px] sm:w-[280px] p-3 rounded-2xl transition-all ${
                  isCompleted
                    ? "bg-emerald-950/10 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                    : isOngoing
                    ? "bg-amber-950/10 border border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/30"
                    : "border border-transparent"
                }`}>
                  {/* Stage Pillar Header */}
                  <div className="mb-4 pb-3 border-b border-zinc-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                        Round {stage.stage_order}
                      </span>
                      <span
                        className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                          isCompleted
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : isOngoing
                            ? "bg-brand/20 text-brand border border-brand/40 animate-pulse"
                            : "bg-zinc-900 text-zinc-500 border border-zinc-800"
                        }`}
                      >
                        {isOngoing ? "● Live Stage" : stage.status}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold uppercase text-white tracking-wider flex items-center gap-1.5 truncate">
                      {isLastStage && <Trophy className="h-4 w-4 text-yellow-500 shrink-0" />}
                      <span className="truncate">{stage.stage_name}</span>
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400">
                      <span>{groups.length} Groups</span>
                      <span>•</span>
                      {stage.qualify_count ? (
                        <span className="text-emerald-400 font-mono text-[10px]">
                          Top {stage.qualify_count} Advance
                        </span>
                      ) : (
                        <span className="text-yellow-400 font-mono text-[10px]">Grand Champion</span>
                      )}
                    </div>
                  </div>

                  {/* Groups Cards List */}
                  <div className="space-y-4 flex-1 flex flex-col justify-around">
                    {groups.length === 0 ? (
                      <div className="p-6 rounded-xl border border-dashed border-zinc-800/80 bg-zinc-900/20 text-center">
                        <Users className="h-6 w-6 text-zinc-600 mx-auto mb-2" />
                        <p className="text-xs font-bold text-zinc-400 uppercase">Draw Pending</p>
                        <p className="text-[10px] text-zinc-500 mt-1 font-sans">
                          Awaiting qualification from earlier rounds
                        </p>
                      </div>
                    ) : (
                      groups.map((group: any) => {
                        const teams = group.stage_group_teams || [];
                        const qualifiedCount = teams.filter((t: any) => t.is_qualified === true).length;
                        const groupCardContent = (
                          <div className="group cursor-pointer rounded-xl bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-zinc-800/90 hover:border-brand/60 hover:shadow-lg hover:shadow-brand/5 p-3.5 transition-all duration-200 relative overflow-hidden block">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-brand" />
                                <h4 className="text-xs font-bold uppercase tracking-wider text-white group-hover:text-brand transition-colors">
                                  {group.group_name}
                                </h4>
                              </div>
                              <span className="text-[10px] font-mono text-zinc-400">
                                {teams.length} Teams
                              </span>
                            </div>

                            {/* Top 3 Preview Teams */}
                            <div className="space-y-1 my-2">
                              {teams.slice(0, 3).map((gt: any, idx: number) => {
                                const t = gt.tournament_teams;
                                const isQ = gt.is_qualified;

                                return (
                                  <div
                                    key={gt.id}
                                    className={`flex items-center justify-between text-[11px] px-2 py-1 rounded transition-colors ${
                                      isQ === true
                                        ? "bg-emerald-500/10 text-emerald-300 font-semibold border border-emerald-500/20"
                                        : "bg-zinc-950/60 text-zinc-300"
                                    }`}
                                  >
                                    <span className="truncate max-w-[160px]">
                                      <span className="font-mono text-zinc-500 text-[9px] mr-1.5">
                                        #{gt.qualification_rank || idx + 1}
                                      </span>
                                      {t?.team_name || "Team"}
                                    </span>
                                    {isQ === true && (
                                      <span className="text-[9px] font-mono font-bold text-emerald-400">
                                        ADV
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                              {teams.length > 3 && (
                                <p className="text-[10px] text-zinc-500 text-center pt-1 font-mono">
                                  + {teams.length - 3} more teams
                                </p>
                              )}
                            </div>

                            {/* Card Footer / Action */}
                            <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-[10px] text-zinc-400">
                              <span>
                                {qualifiedCount > 0 ? (
                                  <span className="text-emerald-400 font-semibold">
                                    {qualifiedCount} Qualified
                                  </span>
                                ) : stage.qualify_count ? (
                                  `Cutoff: Top ${stage.qualify_count}`
                                ) : (
                                  "Final Stage"
                                )}
                              </span>
                              <span className="text-brand group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 font-bold uppercase tracking-wider text-[9px]">
                                View Group <ArrowRight className="h-2.5 w-2.5" />
                              </span>
                            </div>
                          </div>
                        );

                        if (tournamentSlug) {
                          return (
                            <Link
                              key={group.id}
                              href={`/tournaments/${tournamentSlug}/groups/${group.id}`}
                              className="block no-underline"
                            >
                              {groupCardContent}
                            </Link>
                          );
                        }

                        return <div key={group.id}>{groupCardContent}</div>;
                      })
                    )}
                  </div>
                </div>

                {/* Connecting SVG Flow Connector between columns */}
                {!isLastStage && (
                  <div className="flex flex-col justify-center items-center shrink-0">
                    <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-400">
                      <ChevronRight className="h-4 w-4 text-brand" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
