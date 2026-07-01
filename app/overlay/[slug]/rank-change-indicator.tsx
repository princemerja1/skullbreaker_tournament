"use client";

import React from "react";

export interface RankChangeIndicatorProps {
  previousRank?: number;
  currentRank: number;
  isInitialLoad: boolean;
  show: boolean;
}

export function RankChangeIndicator({
  previousRank,
  currentRank,
  isInitialLoad,
  show
}: RankChangeIndicatorProps) {
  const getIndicatorData = () => {
    if (isInitialLoad) {
      return { text: "—", colorClass: "text-zinc-650", glowClass: "", animateClass: "" };
    }
    if (previousRank === undefined) {
      return {
        text: "NEW",
        colorClass: "text-blue-400 border border-blue-500/30 bg-blue-500/5 px-1 py-0.5 rounded text-[9px] tracking-widest font-extrabold uppercase",
        glowClass: "shadow-[0_0_10px_rgba(59,130,246,0.25)]",
        animateClass: "scale-105"
      };
    }

    const diff = previousRank - currentRank;
    if (diff > 0) {
      const isMajor = diff >= 5;
      return {
        text: `▲ +${diff}`,
        colorClass: "text-emerald-500 font-bold",
        glowClass: isMajor
          ? "shadow-[0_0_15px_rgba(16,185,129,0.5)] drop-shadow-[0_0_6px_rgba(16,185,129,0.5)] scale-110 font-extrabold"
          : "drop-shadow-[0_0_3px_rgba(16,185,129,0.3)]",
        animateClass: "translate-y-[-1px]"
      };
    } else if (diff < 0) {
      const absDiff = Math.abs(diff);
      const isMajor = absDiff >= 5;
      return {
        text: `▼ -${absDiff}`,
        colorClass: "text-rose-500 font-bold",
        glowClass: isMajor
          ? "shadow-[0_0_15px_rgba(244,63,94,0.5)] drop-shadow-[0_0_6px_rgba(244,63,94,0.5)] scale-110 font-extrabold"
          : "drop-shadow-[0_0_3px_rgba(244,63,94,0.3)]",
        animateClass: "translate-y-[1px]"
      };
    } else {
      return { text: "—", colorClass: "text-zinc-650", glowClass: "", animateClass: "" };
    }
  };

  const { text, colorClass, glowClass, animateClass } = getIndicatorData();
  const isNeutral = text === "—";

  return (
    <div
      className={`font-oswald text-xs tracking-wider transition-all duration-500 flex items-center justify-center shrink-0 min-w-[28px] ${colorClass} ${glowClass} ${animateClass} ${
        isNeutral
          ? "opacity-30"
          : show
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-75 pointer-events-none"
      }`}
    >
      {text}
    </div>
  );
}
