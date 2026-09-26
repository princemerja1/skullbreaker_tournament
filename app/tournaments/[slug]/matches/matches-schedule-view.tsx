"use client";

import { useState, useMemo } from "react";
import { Calendar, Map, Clock, Filter, Layers, Users } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

type Match = {
  id: string;
  round_name: string;
  map_name: string;
  status: string;
  scheduled_time: string | null;
  match_day?: number | null;
  stage_id?: string | null;
  stage_group_id?: string | null;
};

type Stage = {
  id: string;
  stage_order: number;
  stage_name: string;
  stage_groups?: Array<{
    id: string;
    group_name: string;
  }>;
};

export function MatchesScheduleView({
  tournament,
  matches,
  stages = []
}: {
  tournament: {
    id: string;
    name: string;
    slug: string;
    game: string;
    is_multiple_days?: boolean | null;
  };
  matches: Match[];
  stages?: Stage[];
}) {
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("all");
  const [selectedDay, setSelectedDay] = useState<string>("all");

  const hasStages = stages && stages.length > 0;

  // Find groups belonging to currently selected stage
  const currentStage = stages.find((s) => s.id === selectedStageId);
  const availableGroups = currentStage?.stage_groups || [];

  // Extract distinct days from matches
  const availableDays = useMemo(() => {
    const days = new Set<number>();
    matches.forEach((m) => {
      if (m.match_day != null) days.add(m.match_day);
    });
    return Array.from(days).sort((a, b) => a - b);
  }, [matches]);

  // Filter matches based on selections
  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (selectedStageId !== "all" && m.stage_id !== selectedStageId) {
        return false;
      }
      if (selectedGroupId !== "all" && m.stage_group_id !== selectedGroupId) {
        return false;
      }
      if (selectedDay !== "all" && String(m.match_day ?? 1) !== selectedDay) {
        return false;
      }
      return true;
    });
  }, [matches, selectedStageId, selectedGroupId, selectedDay]);

  // Sort helper by time (ascending, nulls last)
  const sortMatchesByTime = (a: Match, b: Match) => {
    if (!a.scheduled_time && !b.scheduled_time) return 0;
    if (!a.scheduled_time) return 1;
    if (!b.scheduled_time) return -1;
    return new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime();
  };

  // Group matches by day if multiple day view is active and "all" days selected
  const groupedMatches = useMemo(() => {
    if (!tournament.is_multiple_days || selectedDay !== "all") return null;

    const grouped: Record<number, Match[]> = {};
    filteredMatches.forEach((match) => {
      const day = match.match_day || 1;
      if (!grouped[day]) grouped[day] = [];
      grouped[day].push(match);
    });

    Object.keys(grouped).forEach((dayKey) => {
      grouped[Number(dayKey)].sort(sortMatchesByTime);
    });

    return grouped;
  }, [filteredMatches, tournament.is_multiple_days, selectedDay]);

  const sortedFlatMatches = useMemo(() => {
    return [...filteredMatches].sort(sortMatchesByTime);
  }, [filteredMatches]);

  const getMapBackground = (mapName: string) => {
    let bgStyle = {};
    const lowerMap = (mapName || "").toLowerCase();
    if (tournament.game === "BGMI") {
      if (lowerMap === "erangel" || lowerMap === "erangle") {
        bgStyle = { backgroundImage: "url(/logos/map/erangel.jpg)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "miramar") {
        bgStyle = { backgroundImage: "url(/logos/map/miramar.jpg)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "rondo") {
        bgStyle = { backgroundImage: "url(/logos/map/rondo.jpg)", backgroundSize: "cover", backgroundPosition: "center" };
      }
    } else if (tournament.game === "Free Fire") {
      if (lowerMap === "bermuda") {
        bgStyle = { backgroundImage: "url(/logos/map/bermuda.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "purgatory") {
        bgStyle = { backgroundImage: "url(/logos/map/purgatory.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "kalahari") {
        bgStyle = { backgroundImage: "url(/logos/map/kalahari.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "alpine") {
        bgStyle = { backgroundImage: "url(/logos/map/Alpine.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "nexterra") {
        bgStyle = { backgroundImage: "url(/logos/map/Nextera.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      } else if (lowerMap === "solara") {
        bgStyle = { backgroundImage: "url(/logos/map/solara.webp)", backgroundSize: "cover", backgroundPosition: "center" };
      }
    }
    return bgStyle;
  };

  const renderMatchCard = (match: Match) => {
    const bgStyle = getMapBackground(match.map_name);
    const stg = stages.find((s) => s.id === match.stage_id);
    const grp = stg?.stage_groups?.find((g) => g.id === match.stage_group_id);

    return (
      <div
        key={match.id}
        className="relative group overflow-hidden border border-zinc-800/80 bg-zinc-950/40 p-6 hover:border-brand/40 transition-all duration-300 flex flex-col rounded-xl"
        style={bgStyle}
      >
        <div className="absolute inset-0 bg-black/65 group-hover:bg-black/55 transition-colors duration-300" />
        <div className="relative z-10 flex flex-col h-full">
          <div className="flex justify-between items-start mb-4 gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded border ${
                match.status === "completed"
                  ? "bg-zinc-800 text-zinc-400 border-zinc-700"
                  : match.status === "active" || match.status === "live"
                  ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/30 animate-pulse"
                  : "bg-brand/10 text-brand border-brand/30"
              }`}
            >
              {match.status}
            </span>
            {match.stage_id && (
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded bg-brand/20 text-brand border border-brand/40">
                Stage {stg?.stage_order || ""}{grp ? ` • ${grp.group_name}` : ""}
              </span>
            )}
          </div>

          <h3 className="text-xl font-bold uppercase tracking-wider text-white mb-4">
            {match.round_name}
          </h3>

          <div className="space-y-3 mt-auto pt-4 border-t border-zinc-800/50">
            <div className="flex items-center justify-between text-sm font-sans text-zinc-400">
              <div className="flex items-center gap-2">
                <Map className="h-4 w-4 text-brand" />
                <span className="uppercase tracking-widest font-bold text-xs">{match.map_name}</span>
              </div>
              {match.scheduled_time && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
                  <Clock className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{formatDateTime(match.scheduled_time)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* FILTER BAR */}
      {(hasStages || availableDays.length > 1) && (
        <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-950/60 backdrop-blur-md flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 mr-2">
            <Filter className="h-4 w-4 text-brand" /> Filters
          </div>

          {/* Stage Filter */}
          {hasStages && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-mono uppercase">Stage:</span>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => {
                    setSelectedStageId("all");
                    setSelectedGroupId("all");
                  }}
                  className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                    selectedStageId === "all"
                      ? "bg-brand text-white shadow-lg shadow-brand/20"
                      : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                  }`}
                >
                  All
                </button>
                {stages.map((stg) => (
                  <button
                    key={stg.id}
                    onClick={() => {
                      setSelectedStageId(stg.id);
                      setSelectedGroupId("all");
                    }}
                    className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                      selectedStageId === stg.id
                        ? "bg-brand text-white shadow-lg shadow-brand/20"
                        : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    Stage {stg.stage_order}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Group Filter */}
          {hasStages && selectedStageId !== "all" && availableGroups.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-mono uppercase">Group:</span>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setSelectedGroupId("all")}
                  className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                    selectedGroupId === "all"
                      ? "bg-brand text-white shadow-lg shadow-brand/20"
                      : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                  }`}
                >
                  All
                </button>
                {availableGroups.map((grp) => (
                  <button
                    key={grp.id}
                    onClick={() => setSelectedGroupId(grp.id)}
                    className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                      selectedGroupId === grp.id
                        ? "bg-brand text-white shadow-lg shadow-brand/20"
                        : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    {grp.group_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Day Filter */}
          {availableDays.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500 font-mono uppercase">Day:</span>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setSelectedDay("all")}
                  className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                    selectedDay === "all"
                      ? "bg-brand text-white shadow-lg shadow-brand/20"
                      : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                  }`}
                >
                  All Days
                </button>
                {availableDays.map((dayNum) => (
                  <button
                    key={dayNum}
                    onClick={() => setSelectedDay(String(dayNum))}
                    className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider transition-colors ${
                      selectedDay === String(dayNum)
                        ? "bg-brand text-white shadow-lg shadow-brand/20"
                        : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    Day {dayNum}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MATCH CARDS */}
      {filteredMatches.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
          <Calendar className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
            No Matches Found
          </h3>
          <p className="text-sm font-sans text-zinc-500 mt-2">
            No matches match the selected stage, group, or day filters.
          </p>
        </div>
      ) : groupedMatches ? (
        <div className="space-y-12 animate-fade-in">
          {Object.keys(groupedMatches)
            .map(Number)
            .sort((a, b) => a - b)
            .map((dayNum) => {
              const dayMatches = groupedMatches[dayNum] || [];
              if (dayMatches.length === 0) return null;
              return (
                <div key={dayNum} className="space-y-6">
                  <div className="flex items-center gap-4">
                    <h2 className="text-2xl font-bold uppercase tracking-widest text-brand font-mono">
                      Day {dayNum}
                    </h2>
                    <div className="h-px bg-zinc-850 flex-1" />
                    <span className="text-xs font-mono text-zinc-500">{dayMatches.length} matches</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {dayMatches.map((m) => renderMatchCard(m))}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedFlatMatches.map((m) => renderMatchCard(m))}
        </div>
      )}
    </div>
  );
}
