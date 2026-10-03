"use client";

import React from "react";
import { Check, Clock, Swords, XCircle, Trophy } from "lucide-react";
import { QualifierJourney } from "@/types/qualifier";

interface QualificationStatusCalloutProps {
  journey: QualifierJourney;
}

export function QualificationStatusCallout({ journey }: QualificationStatusCalloutProps) {
  const { overall_status, stages, current_stage_index } = journey;
  const currentStage = stages[current_stage_index] || stages[0];

  if (overall_status === "awaiting_draw") {
    return (
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-yellow-500/40 bg-yellow-500/10 text-yellow-300 text-xs sm:text-sm font-semibold mb-4 sm:mb-6 animate-pulse">
        <Clock className="w-4 h-4 text-yellow-400 shrink-0" />
        <span>Awaiting Group Draw — Team registration is verified. Lobby slots will be assigned during the stage draw.</span>
      </div>
    );
  }

  if (overall_status === "in_progress") {
    return (
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20 text-cyan-200 text-xs sm:text-sm font-semibold mb-4 sm:mb-6">
        <div className="flex items-center gap-2.5">
          <Swords className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            Stage Active: <strong className="text-white uppercase">{currentStage?.stage_name}</strong>
            {currentStage?.group_name ? ` · ${currentStage.group_name}` : ""}
          </span>
        </div>
        {currentStage?.qualification_rank && (
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-cyan-900/50 border border-cyan-700/60 text-cyan-300">
            Current Rank: #{currentStage.qualification_rank}
          </span>
        )}
      </div>
    );
  }

  if (overall_status === "qualified") {
    return (
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-emerald-500/50 bg-emerald-950/40 text-emerald-300 text-xs sm:text-sm font-bold mb-4 sm:mb-6 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>QUALIFIED — Your squad has secured qualification to the next stage!</span>
      </div>
    );
  }

  if (overall_status === "eliminated") {
    return (
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-red-800/60 bg-red-950/30 text-red-300 text-xs sm:text-sm font-semibold mb-4 sm:mb-6">
        <XCircle className="w-4 h-4 text-red-400 shrink-0" />
        <span>ELIMINATED — Team fell below the qualification cutoff in {currentStage?.stage_name}.</span>
      </div>
    );
  }

  if (overall_status === "champion") {
    return (
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-yellow-500/60 bg-gradient-to-r from-yellow-950/50 via-amber-900/30 to-yellow-950/50 text-yellow-300 text-xs sm:text-sm font-black mb-4 sm:mb-6 shadow-[0_0_20px_rgba(234,179,8,0.25)]">
        <Trophy className="w-5 h-5 text-yellow-400 shrink-0 animate-bounce" />
        <span className="tracking-wide uppercase">🏆 TOURNAMENT CHAMPIONS — Congratulations on the victory!</span>
      </div>
    );
  }

  return null;
}
