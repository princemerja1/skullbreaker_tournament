"use client";

import React from "react";
import { Lock, Unlock } from "lucide-react";
import { StageStatus } from "@/types";

interface RosterLockBadgeProps {
  stageStatus: StageStatus | null | undefined;
  isMultiStage?: boolean;
}

export function RosterLockBadge({ stageStatus, isMultiStage }: RosterLockBadgeProps) {
  if (!isMultiStage) return null;

  const isLocked = stageStatus === "ongoing" || stageStatus === "completed";

  if (isLocked) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-950/60 border border-red-800/80 text-red-400">
        <Lock className="w-3 h-3 text-red-400" />
        Roster Locked
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-950/40 border border-emerald-800/60 text-emerald-400">
      <Unlock className="w-3 h-3 text-emerald-400" />
      Roster Editable
    </span>
  );
}
