"use client";

import React, { useMemo, useState } from "react";
import { Trophy, Target, ChevronDown, ChevronUp, Layers } from "lucide-react";

interface StageMatchHistoryProps {
  matchHistory: any[];
  isMultiStage?: boolean;
}

export function StageMatchHistory({ matchHistory }: StageMatchHistoryProps) {
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});

  const toggleStage = (stageKey: string) => {
    setCollapsedStages((prev) => ({
      ...prev,
      [stageKey]: !prev[stageKey],
    }));
  };

  // Group matches by tournament and stage
  const groupedMatches = useMemo(() => {
    const groups: {
      key: string;
      tournamentName: string;
      stageName: string;
      stageOrder: number;
      groupName?: string;
      matches: any[];
    }[] = [];

    const groupMap = new Map<string, typeof groups[0]>();

    for (const res of matchHistory) {
      const match = res.tournament_matches;
      const tournamentName = match?.tournaments?.name || "Tournament";
      const stageName = match?.tournament_stages?.stage_name;
      const stageOrder = match?.tournament_stages?.stage_order ?? 99;
      const groupName = match?.stage_groups?.group_name;

      const groupKey = stageName
        ? `${tournamentName}__${stageName}`
        : `${tournamentName}__all`;

      if (!groupMap.has(groupKey)) {
        groupMap.set(groupKey, {
          key: groupKey,
          tournamentName,
          stageName: stageName || "All Matches",
          stageOrder,
          groupName,
          matches: [],
        });
      }

      groupMap.get(groupKey)!.matches.push(res);
    }

    return Array.from(groupMap.values()).sort((a, b) => a.stageOrder - b.stageOrder);
  }, [matchHistory]);

  if (!matchHistory || matchHistory.length === 0) {
    return (
      <div className="text-center py-12 border border-zinc-800 rounded-lg bg-zinc-900/50">
        <Trophy className="h-10 w-10 sm:h-12 sm:w-12 text-zinc-700 mx-auto mb-3 sm:mb-4" />
        <p className="text-zinc-500 font-sans text-xs sm:text-sm">No matches played yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupedMatches.map((stageGroup) => {
        const isCollapsed = Boolean(collapsedStages[stageGroup.key]);
        const totalKills = stageGroup.matches.reduce((sum, m) => sum + (m.kills || 0), 0);
        const totalPoints = stageGroup.matches.reduce((sum, m) => sum + (m.points || 0), 0);

        return (
          <div
            key={stageGroup.key}
            className="rounded-2xl border border-zinc-800 bg-zinc-950/40 overflow-hidden shadow-xl"
          >
            {/* Stage Accordion Header */}
            <div
              onClick={() => toggleStage(stageGroup.key)}
              className="p-4 sm:p-5 bg-zinc-900/60 border-b border-zinc-800/80 flex items-center justify-between cursor-pointer hover:bg-zinc-900 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-lg bg-brand/10 border border-brand/20 text-brand">
                  <Layers className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-xs text-brand font-bold uppercase tracking-widest px-2 py-0.5 border border-brand/30 bg-brand/10 rounded">
                      {stageGroup.tournamentName}
                    </span>
                    {stageGroup.groupName && (
                      <span className="text-[10px] sm:text-xs text-zinc-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-800/80">
                        {stageGroup.groupName}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold uppercase text-white mt-1">
                    {stageGroup.stageName}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-zinc-400">
                  <span>{stageGroup.matches.length} matches</span>
                  <span>·</span>
                  <span className="text-white font-bold">{totalKills} kills</span>
                  <span>·</span>
                  <span className="text-brand font-bold">{totalPoints} pts</span>
                </div>
                {isCollapsed ? (
                  <ChevronDown className="w-5 h-5 text-zinc-400" />
                ) : (
                  <ChevronUp className="w-5 h-5 text-zinc-400" />
                )}
              </div>
            </div>

            {/* Stage Matches Body */}
            {!isCollapsed && (
              <div className="p-3 sm:p-4 space-y-3">
                {stageGroup.matches.map((result) => (
                  <div
                    key={result.id}
                    className="glass-card border border-zinc-800/80 p-3 sm:p-4 rounded-xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4 bg-zinc-900/30 hover:border-zinc-700/80 transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm sm:text-base font-bold uppercase text-white">
                          {result.tournament_matches?.round_name || "Match"}
                        </h4>
                        {result.tournament_matches?.match_day && (
                          <span className="text-[10px] font-mono text-zinc-500 uppercase px-1.5 py-0.5 rounded bg-zinc-800/60">
                            Day {result.tournament_matches.match_day}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 font-mono mt-0.5">
                        Map: {result.tournament_matches?.map_name || "TBD"}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full md:w-auto">
                      <div className="text-center p-2 bg-zinc-900/50 rounded-lg border border-zinc-800 min-w-[65px] sm:min-w-[75px]">
                        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
                          Kills
                        </p>
                        <p className="text-base sm:text-lg font-bold text-white flex items-center justify-center gap-1 font-mono">
                          <Target className="h-3.5 w-3.5 text-brand" /> {result.kills || 0}
                        </p>
                      </div>
                      <div className="text-center p-2 bg-zinc-900/50 rounded-lg border border-zinc-800 min-w-[65px] sm:min-w-[75px]">
                        <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
                          Place
                        </p>
                        <p className="text-base sm:text-lg font-bold text-white font-mono">
                          #{result.placement || "-"}
                        </p>
                      </div>
                      <div className="text-center p-2 bg-brand/10 rounded-lg border border-brand/30 min-w-[65px] sm:min-w-[75px]">
                        <p className="text-[9px] text-brand font-bold uppercase tracking-widest mb-0.5">
                          Points
                        </p>
                        <p className="text-base sm:text-lg font-bold text-brand font-mono">
                          {result.points || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
