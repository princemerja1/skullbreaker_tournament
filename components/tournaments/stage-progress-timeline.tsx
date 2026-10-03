"use client";

import React from "react";
import { Check, Clock, CircleDot } from "lucide-react";
import { StageStatus } from "@/types";

interface StageInfo {
  id: string;
  stage_name: string;
  stage_order: number;
  stage_type: string;
  status: StageStatus;
}

interface StageProgressTimelineProps {
  stages: StageInfo[];
  currentStageId?: string;
  onSelectStage?: (stageId: string) => void;
}

export function StageProgressTimeline({
  stages,
  currentStageId,
  onSelectStage,
}: StageProgressTimelineProps) {
  if (!stages || stages.length === 0) return null;

  const sortedStages = [...stages].sort((a, b) => a.stage_order - b.stage_order);

  return (
    <div className="w-full overflow-x-auto py-4 px-2 no-scrollbar">
      <div className="flex items-center min-w-max mx-auto justify-center gap-2">
        {sortedStages.map((stage, idx) => {
          const isCompleted = stage.status === "completed";
          const isOngoing = stage.status === "ongoing";
          const isCurrent = currentStageId ? stage.id === currentStageId : isOngoing;

          let badgeColor = "bg-zinc-800 text-zinc-400 border-zinc-700";
          if (isCompleted) {
            badgeColor = "bg-emerald-950/80 text-emerald-400 border-emerald-600/80 shadow-[0_0_12px_rgba(16,185,129,0.25)]";
          } else if (isOngoing) {
            badgeColor = "bg-amber-950/80 text-amber-400 border-amber-600/80 shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-pulse";
          }

          return (
            <React.Fragment key={stage.id}>
              {/* Stage Node */}
              <button
                type="button"
                onClick={() => onSelectStage?.(stage.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${badgeColor} ${
                  isCurrent ? "ring-2 ring-amber-500/50 scale-105" : "hover:border-zinc-500"
                }`}
              >
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-black/40 text-xs font-mono">
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : isOngoing ? (
                    <CircleDot className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  )}
                </span>
                <span className="capitalize">{stage.stage_name}</span>
                <span className="text-[10px] font-mono opacity-60 uppercase">({stage.status})</span>
              </button>

              {/* Connecting Line */}
              {idx < sortedStages.length - 1 && (
                <div
                  className={`w-8 h-0.5 rounded transition-all ${
                    isCompleted ? "bg-emerald-500" : "bg-zinc-800"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
