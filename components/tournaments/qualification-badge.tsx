"use client";

import React from "react";
import { Check, ShieldAlert, Award, Star, Clock } from "lucide-react";

interface QualificationBadgeProps {
  rank: number;
  cutoff: number;
  isQualified: boolean | null;
  isDisqualified: boolean;
  isWildcard: boolean;
  compact?: boolean;
}

export function QualificationBadge({
  rank,
  cutoff,
  isQualified,
  isDisqualified,
  isWildcard,
  compact = false,
}: QualificationBadgeProps) {
  if (isDisqualified) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded uppercase tracking-wider bg-red-950/80 text-red-400 border border-red-800/80 ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Disqualified from tournament"
      >
        <ShieldAlert className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        DQ
      </span>
    );
  }

  if (isWildcard) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded uppercase tracking-wider bg-purple-950/80 text-purple-300 border border-purple-700/80 ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Wildcard Entry"
      >
        <Star className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {compact ? "Wild" : "Wildcard"}
      </span>
    );
  }

  if (isQualified === true) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded uppercase tracking-wider bg-emerald-950/80 text-emerald-400 border border-emerald-600/80 ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Qualified for Next Stage"
      >
        <Check className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {compact ? "Q" : "Qualified"}
      </span>
    );
  }

  if (isQualified === false) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded uppercase tracking-wider bg-zinc-900 text-zinc-500 border border-zinc-800 ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Eliminated from this stage"
      >
        {compact ? "ELIM" : "Eliminated"}
      </span>
    );
  }

  // When stage is ongoing / unranked
  if (cutoff > 0 && (rank === cutoff || rank === cutoff + 1)) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold rounded uppercase tracking-wider bg-amber-950/80 text-amber-400 border border-amber-600/80 animate-pulse ${
          compact ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
        }`}
        title="Close to cutoff line"
      >
        <Award className={compact ? "w-3 h-3" : "w-3.5 h-3.5"} />
        {compact ? "Bubble" : "On Bubble"}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono font-medium rounded bg-zinc-900/60 text-zinc-400 border border-zinc-800 ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs"
      }`}
    >
      <Clock className="w-3 h-3" />
      #{rank}
    </span>
  );
}
