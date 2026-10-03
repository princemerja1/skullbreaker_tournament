"use client";

import React from "react";
import { Check, CircleDot, Clock, ShieldAlert, Trophy, Users, Crosshair } from "lucide-react";
import { QualifierJourney } from "@/types/qualifier";

interface TournamentJourneyTrackerProps {
  journey: QualifierJourney;
  teamName: string;
}

export function TournamentJourneyTracker({ journey, teamName }: TournamentJourneyTrackerProps) {
  const { stages, current_stage_index, overall_status } = journey;

  if (!stages || stages.length === 0) {
    return (
      <div className="p-3 sm:p-4 bg-zinc-900/40 rounded-xl border border-zinc-800/80">
        <p className="text-xs text-zinc-400 font-sans">
          Stages are currently being configured for this tournament.
        </p>
      </div>
    );
  }

  const currentStage = stages[current_stage_index] || stages[0];
  const progressPercent =
    currentStage.total_matches_in_group > 0
      ? Math.round(
          (currentStage.completed_matches_in_group / currentStage.total_matches_in_group) * 100
        )
      : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Visual Stepper */}
      <div className="p-3 sm:p-4 bg-zinc-900/60 rounded-xl border border-zinc-800/80 shadow-inner">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] sm:text-xs text-zinc-400 font-bold uppercase tracking-widest">
            Tournament Journey
          </span>
          <span className="text-[10px] sm:text-xs font-mono text-zinc-500">
            Stage {current_stage_index + 1} of {stages.length}
          </span>
        </div>

        <div className="w-full overflow-x-auto no-scrollbar py-2">
          <div className="flex items-center min-w-max gap-1 sm:gap-2">
            {stages.map((stage, idx) => {
              const isPast =
                stage.stage_status === "completed" || idx < current_stage_index;
              const isCurrent = idx === current_stage_index;
              const isFuture = idx > current_stage_index;

              let nodeStyle = "border-zinc-800 bg-zinc-900/60 text-zinc-500";
              if (isCurrent) {
                nodeStyle =
                  "border-brand bg-brand/10 text-brand shadow-[0_0_12px_rgba(255,70,85,0.3)] ring-1 ring-brand/40";
              } else if (isPast) {
                if (stage.is_qualified === false) {
                  nodeStyle = "border-red-900/80 bg-red-950/40 text-red-400";
                } else {
                  nodeStyle = "border-emerald-700/80 bg-emerald-950/40 text-emerald-400";
                }
              }

              return (
                <React.Fragment key={stage.stage_id}>
                  <div className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${nodeStyle}`}>
                    <span className="flex items-center justify-center w-4 h-4 rounded-full text-[10px]">
                      {isPast && stage.is_qualified === false ? (
                        <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                      ) : isPast ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : isCurrent ? (
                        <CircleDot className="w-3.5 h-3.5 text-brand animate-pulse" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      )}
                    </span>
                    <span className="truncate max-w-[90px] sm:max-w-[120px] uppercase text-[11px] sm:text-xs">
                      {stage.stage_name}
                    </span>
                  </div>

                  {idx < stages.length - 1 && (
                    <div
                      className={`w-4 sm:w-6 h-0.5 rounded transition-all ${
                        isPast
                          ? "bg-emerald-600/80"
                          : isCurrent
                          ? "bg-brand/60"
                          : "bg-zinc-800"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Stage Detail HUD */}
      <div className="p-3.5 sm:p-4 bg-zinc-950/60 rounded-xl border border-zinc-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-brand/10 border border-brand/30 text-brand">
              Active Stage
            </span>
            <span className="text-white font-extrabold text-xs sm:text-sm uppercase">
              {currentStage.stage_name}
            </span>
          </div>

          {currentStage.group_name && (
            <span className="text-xs sm:text-sm font-extrabold text-brand uppercase tracking-wide">
              {currentStage.group_name}
            </span>
          )}
        </div>

        {/* Group Slot & Standings */}
        {currentStage.group_id ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <div className="p-2 sm:p-2.5 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
              <span className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">
                Group Slot
              </span>
              <span className="text-sm sm:text-base font-black text-white font-mono">
                {currentStage.seed ? `Slot ${currentStage.seed}` : "Assigned"}
              </span>
            </div>

            <div className="p-2 sm:p-2.5 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
              <span className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">
                Rank
              </span>
              <span className="text-sm sm:text-base font-black text-white font-mono">
                {currentStage.qualification_rank ? `#${currentStage.qualification_rank}` : "Unranked"}
              </span>
            </div>

            <div className="p-2 sm:p-2.5 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
              <span className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">
                Points
              </span>
              <span className="text-sm sm:text-base font-black text-brand font-mono">
                {currentStage.total_points} pts
              </span>
            </div>

            <div className="p-2 sm:p-2.5 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
              <span className="text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">
                Finishes
              </span>
              <span className="text-sm sm:text-base font-black text-zinc-200 font-mono flex items-center gap-1">
                <Crosshair className="w-3 h-3 text-brand inline" />
                {currentStage.total_kills}
              </span>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-zinc-900/30 rounded-lg border border-zinc-800/60 text-center">
            <p className="text-xs text-yellow-400 font-medium">
              Awaiting Group Draw — Group & lobby slot will be revealed once stage draw completes.
            </p>
          </div>
        )}

        {/* Match completion bar if group has matches */}
        {currentStage.total_matches_in_group > 0 && (
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-[10px] sm:text-xs text-zinc-400 font-mono">
              <span>
                Matches: {currentStage.completed_matches_in_group} / {currentStage.total_matches_in_group} Completed
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
