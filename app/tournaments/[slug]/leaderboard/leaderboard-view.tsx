"use client";

import { useState, useMemo, useEffect, useCallback, Fragment } from "react";
import { Trophy, ShieldAlert, Sparkles, Filter, RefreshCw, Radio, Flame, CheckCircle2 } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase/client";
import { getPlacementPoints } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Team = {
  id: string;
  team_name: string;
  logo_url: string;
  registration_id: string;
  is_disqualified?: boolean;
  disqualification_reason?: string;
};

type Match = {
  id: string;
  round_name: string;
  map_name: string;
  status: string;
  match_day?: number;
};

type MatchResult = {
  id?: string;
  match_id: string;
  team_id: string;
  kills: number;
  placement: number;
  points: number;
  penalty_points?: number;
  penalty_reason?: string | null;
};

export function LeaderboardView({
  tournament: initialTournament,
  teams: initialTeams,
  matches: initialMatches,
  matchResults: initialMatchResults,
  stages = [],
}: {
  tournament: any;
  teams: Team[];
  matches: Match[];
  matchResults: MatchResult[];
  stages?: any[];
}) {
  const [tournament, setTournament] = useState(initialTournament);
  const [teams, setTeams] = useState<Team[]>(initialTeams);
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [matchResults, setMatchResults] = useState<MatchResult[]>(initialMatchResults);

  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("all");
  const [selectedRound, setSelectedRound] = useState<string>("Overall");
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  // Sync props when initial server props update
  useEffect(() => {
    setTournament(initialTournament);
  }, [initialTournament]);

  useEffect(() => {
    setTeams(initialTeams);
  }, [initialTeams]);

  useEffect(() => {
    setMatches(initialMatches);
  }, [initialMatches]);

  useEffect(() => {
    setMatchResults(initialMatchResults);
  }, [initialMatchResults]);

  // Fetch Latest Data Function
  const fetchLatestData = useCallback(async () => {
    setIsSyncing(true);
    const supabase = createBrowserClient();
    try {
      const [tRes, mRes, tmRes] = await Promise.all([
        supabase
          .from("tournament_teams")
          .select("id, team_name, logo_url, registration_id, is_disqualified, disqualification_reason")
          .eq("tournament_id", initialTournament.id)
          .eq("payment_status", "verified"),
        supabase
          .from("tournament_matches")
          .select("id, round_name, map_name, status, match_day")
          .eq("tournament_id", initialTournament.id)
          .in("status", ["completed", "active", "live"]),
        supabase
          .from("tournaments")
          .select("id, name, slug, game, status")
          .eq("id", initialTournament.id)
          .single(),
      ]);

      if (tmRes.data) setTournament(tmRes.data);
      if (tRes.data) setTeams(tRes.data);

      if (mRes.data) {
        setMatches(mRes.data);
        const matchIds = mRes.data.map((m) => m.id);
        if (matchIds.length > 0) {
          const { data: results } = await supabase
            .from("match_results")
            .select("id, match_id, team_id, kills, placement, points, penalty_points, penalty_reason")
            .in("match_id", matchIds);
          if (results) setMatchResults(results);
        } else {
          setMatchResults([]);
        }
      }
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Error fetching live leaderboard:", err);
    } finally {
      setIsSyncing(false);
    }
  }, [initialTournament.id]);

  // Realtime Supabase Subscription
  useEffect(() => {
    const supabase = createBrowserClient();

    const channel = supabase
      .channel(`live-leaderboard-${initialTournament.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_results" },
        () => {
          fetchLatestData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournament_matches",
          filter: `tournament_id=eq.${initialTournament.id}`,
        },
        () => {
          fetchLatestData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournament_teams",
          filter: `tournament_id=eq.${initialTournament.id}`,
        },
        () => {
          fetchLatestData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournaments",
          filter: `id=eq.${initialTournament.id}`,
        },
        (payload: any) => {
          if (payload.new) {
            setTournament((prev: any) => ({ ...prev, ...payload.new }));
          }
          fetchLatestData();
        }
      )
      .on("broadcast", { event: "overlay-update" }, () => {
        fetchLatestData();
      })
      .on("broadcast", { event: "score-update" }, () => {
        fetchLatestData();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setIsRealtimeConnected(true);
        } else {
          setIsRealtimeConnected(false);
        }
      });

    // Also establish gentle 10s background sync when matches are live or ongoing
    const isTournamentActive =
      tournament.status === "ongoing" ||
      matches.some((m) => m.status === "active" || m.status === "live");

    let intervalId: NodeJS.Timeout | null = null;
    if (isTournamentActive) {
      intervalId = setInterval(() => {
        fetchLatestData();
      }, 10000);
    }

    return () => {
      supabase.removeChannel(channel);
      if (intervalId) clearInterval(intervalId);
    };
  }, [initialTournament.id, tournament.status, matches, fetchLatestData]);

  const activeMatch = matches.find((m) => m.status === "active" || m.status === "live");

  const rounds = useMemo(() => {
    const uniqueRounds = new Set(matches.map((m) => m.round_name));
    return ["Overall", ...Array.from(uniqueRounds)];
  }, [matches]);

  const leaderboard = useMemo(() => {
    const activeStage = stages.find((s) => s.id === selectedStageId);
    const activeGroup = activeStage?.stage_groups?.find((g: any) => g.id === selectedGroupId);

    // If a stage or group is selected, filter eligible teams
    let eligibleTeamIds: Set<string> | null = null;
    if (selectedGroupId !== "all" && activeGroup) {
      eligibleTeamIds = new Set((activeGroup.stage_group_teams || []).map((t: any) => t.team_id));
    } else if (selectedStageId !== "all" && activeStage) {
      const stageTeams: string[] = [];
      (activeStage.stage_groups || []).forEach((g: any) => {
        (g.stage_group_teams || []).forEach((t: any) => stageTeams.push(t.team_id));
      });
      eligibleTeamIds = new Set(stageTeams);
    }

    const teamStats = new Map();
    teams.forEach((team) => {
      if (eligibleTeamIds && !eligibleTeamIds.has(team.id)) return;

      teamStats.set(team.id, {
        ...team,
        total_kills: 0,
        total_placement: 0,
        total_placement_points: 0,
        total_points: 0,
        total_penalties: 0,
        matches_played: 0,
        round_results: {} as Record<
          string,
          {
            placement: number;
            kills: number;
            points: number;
            penalty_points?: number;
            penalty_reason?: string | null;
          }
        >,
      });
    });

    // Filter matches by stage and group if specified
    const filteredMatches = matches.filter((m: any) => {
      if (selectedStageId !== "all" && m.stage_id && m.stage_id !== selectedStageId) return false;
      if (selectedGroupId !== "all" && m.stage_group_id && m.stage_group_id !== selectedGroupId) return false;
      if (selectedRound !== "Overall" && m.round_name !== selectedRound) return false;
      return true;
    });

    const filteredMatchIds = new Set(filteredMatches.map((m) => m.id));

    matchResults.forEach((result) => {
      if (!filteredMatchIds.has(result.match_id)) return;

      const match = matches.find((m) => m.id === result.match_id);
      if (!match) return;

      const team = teamStats.get(result.team_id);
      if (team) {
        team.total_kills += result.kills;
        team.total_placement += result.placement;
        team.total_placement_points += getPlacementPoints(result.placement);
        team.total_points += result.points;
        team.total_penalties += result.penalty_points || 0;
        team.matches_played += 1;
        team.round_results[match.round_name] = {
          placement: result.placement,
          kills: result.kills,
          points: result.points,
          penalty_points: result.penalty_points || 0,
          penalty_reason: result.penalty_reason || null,
        };
      }
    });

    return Array.from(teamStats.values())
      .filter((team) => team.matches_played > 0 || selectedRound === "Overall")
      .sort((a, b) => {
        // Disqualified teams placed at bottom
        if (a.is_disqualified && !b.is_disqualified) return 1;
        if (!a.is_disqualified && b.is_disqualified) return -1;
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        if (b.total_placement_points !== a.total_placement_points) return b.total_placement_points - a.total_placement_points;
        return b.total_kills - a.total_kills;
      });
  }, [teams, matches, matchResults, selectedRound, selectedStageId, selectedGroupId, stages]);

  const activeStage = stages.find((s) => s.id === selectedStageId);
  const currentQualifyCutoff =
    selectedStageId !== "all" && activeStage?.qualify_count ? activeStage.qualify_count : null;

  const hasMatchesOrStarted =
    tournament.status === "ongoing" ||
    tournament.status === "completed" ||
    matches.length > 0;

  if (!hasMatchesOrStarted) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
        <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
          Tournament Not Started
        </h3>
        <p className="text-sm font-sans text-zinc-500 mt-2">
          The leaderboard will go live once the tournament begins and match rounds are scheduled.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Real-Time Status & Live Sync Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2.5 w-2.5 relative">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isRealtimeConnected ? "bg-emerald-400" : "bg-yellow-400"
              }`}
            ></span>
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isRealtimeConnected ? "bg-emerald-500" : "bg-yellow-500"
              }`}
            ></span>
          </span>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            {isRealtimeConnected ? "Real-Time Sync Active" : "Connecting Live Stream..."}
          </span>
          <span className="text-[10px] text-zinc-500 font-mono hidden md:inline">
            • Last synced {lastUpdated.toLocaleTimeString()}
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            onClick={fetchLatestData}
            disabled={isSyncing}
            variant="outline"
            size="sm"
            className="h-7 px-2.5 bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white text-[11px] font-mono gap-1.5"
          >
            <RefreshCw className={`h-3 w-3 text-brand ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Syncing..." : "Sync Scores"}
          </Button>
        </div>
      </div>

      {/* 2. Active Match in Progress Glowing Banner */}
      {activeMatch && (
        <div className="p-4 bg-gradient-to-r from-red-950/50 via-zinc-900/80 to-zinc-950 border border-red-500/40 rounded-xl flex items-center justify-between shadow-lg shadow-red-500/5">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-red-400 font-mono">
                  MATCH LIVE NOW: {activeMatch.round_name}
                </span>
                <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded font-bold bg-red-500/20 text-red-300 border border-red-500/30">
                  Streaming
                </span>
              </div>
              <p className="text-xs text-zinc-300 font-sans mt-0.5">
                Map: <strong className="text-white">{activeMatch.map_name}</strong> • Scores & kills are streaming live
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stage & Group Pill Filters for Multi-Stage Tournaments */}
      {stages && stages.length > 0 && (
        <div className="space-y-3 mb-6">
          {/* Stage Filter */}
          <div className="flex flex-wrap items-center gap-2 bg-zinc-900/40 p-2.5 rounded-xl border border-zinc-800">
            <span className="text-zinc-500 px-3 uppercase tracking-widest text-xs font-bold font-mono">
              Stage:
            </span>
            <button
              onClick={() => {
                setSelectedStageId("all");
                setSelectedGroupId("all");
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                selectedStageId === "all"
                  ? "bg-brand text-white shadow-md shadow-brand/20"
                  : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
              }`}
            >
              Overall Tournament
            </button>
            {stages.map((stage: any) => (
              <button
                key={stage.id}
                onClick={() => {
                  setSelectedStageId(stage.id);
                  setSelectedGroupId("all");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedStageId === stage.id
                    ? "bg-brand text-white shadow-md shadow-brand/20"
                    : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
                }`}
              >
                {stage.stage_name}
              </button>
            ))}
          </div>

          {/* Group Filter (when a specific stage is selected and has groups) */}
          {selectedStageId !== "all" &&
            (() => {
              const currentStage = stages.find((s) => s.id === selectedStageId);
              const groups = currentStage?.stage_groups || [];
              if (groups.length === 0) return null;

              return (
                <div className="flex flex-wrap items-center gap-2 bg-zinc-900/20 p-2 rounded-lg border border-zinc-800/60 animate-fade-in">
                  <span className="text-zinc-500 px-3 uppercase tracking-widest text-[11px] font-bold font-mono">
                    Group:
                  </span>
                  <button
                    onClick={() => setSelectedGroupId("all")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${
                      selectedGroupId === "all"
                        ? "bg-zinc-800 text-white border border-zinc-700"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    All Groups
                  </button>
                  {groups.map((group: any) => (
                    <button
                      key={group.id}
                      onClick={() => setSelectedGroupId(group.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${
                        selectedGroupId === group.id
                          ? "bg-zinc-800 text-brand border border-brand/40"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {group.group_name} ({group.stage_group_teams?.length || 0})
                    </button>
                  ))}
                </div>
              );
            })()}
        </div>
      )}

      {/* 3. Round Selector Filter */}
      {rounds.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8 bg-zinc-900/30 p-2 rounded-xl border border-zinc-800/50">
          <div className="flex items-center gap-2 text-zinc-500 px-3 uppercase tracking-widest text-xs font-bold mr-2">
            <Filter className="h-4 w-4" /> Filter by Round
          </div>
          {rounds.map((round) => (
            <button
              key={round}
              onClick={() => setSelectedRound(round)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                selectedRound === round
                  ? "bg-brand text-white shadow-[0_0_15px_rgba(255,70,85,0.4)]"
                  : "bg-zinc-900/50 text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-800"
              }`}
            >
              {round}
            </button>
          ))}
        </div>
      )}

      {/* 4. Leaderboard Table / Mobile Cards */}
      {leaderboard.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-12 text-center glass-card">
          <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider">
            No Scores Recorded Yet
          </h3>
          <p className="text-sm font-sans text-zinc-500 mt-2">
            Scores for {selectedRound} will update in real time as matches conclude.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Mobile List View (rendered on mobile screens only) */}
          <div className="block md:hidden space-y-4">
            {leaderboard.map((entry, index) => {
              const rank = index + 1;
              return (
                <div key={entry.id}>
                  <div
                    className={`border rounded-xl relative overflow-hidden bg-gradient-to-r p-5 shadow-lg transition-all ${
                    rank === 1
                      ? "border-yellow-500/40 from-yellow-500/[0.04] to-zinc-950/90 shadow-yellow-500/[0.02]"
                      : rank === 2
                      ? "border-zinc-500/30 from-zinc-500/[0.02] to-zinc-950/90"
                      : rank === 3
                      ? "border-amber-600/30 from-amber-600/[0.02] to-zinc-950/90"
                      : "border-zinc-800/80 from-zinc-900/40 to-zinc-950/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {/* Stylized Rank Badge */}
                      <div
                        className={`h-10 w-10 rounded-lg flex items-center justify-center font-bold text-base shadow-inner ${
                          rank === 1
                            ? "bg-gradient-to-br from-yellow-400 to-yellow-600 text-black shadow-yellow-300/50"
                            : rank === 2
                            ? "bg-gradient-to-br from-zinc-400 to-zinc-600 text-black shadow-zinc-300/50"
                            : rank === 3
                            ? "bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-amber-500/50"
                            : "bg-zinc-900 border border-zinc-800 text-zinc-400"
                        }`}
                      >
                        {rank === 1 ? <Trophy className="h-5 w-5" /> : `${rank}`}
                      </div>

                      {entry.logo_url ? (
                        <img
                          src={entry.logo_url}
                          alt={entry.team_name}
                          className="h-11 w-11 rounded-full border border-zinc-800 object-cover bg-zinc-900 shadow-md"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-full bg-zinc-800 flex items-center justify-center text-sm text-zinc-400 font-bold border border-zinc-700 shadow-md">
                          {entry.team_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}

                      <div>
                        <h4 className="font-extrabold text-white text-base tracking-wide uppercase">
                          {entry.team_name}
                        </h4>
                        <p className="text-[10px] text-zinc-500 font-mono tracking-wider">
                          ID: {entry.registration_id}
                        </p>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
                        Total Pts
                      </p>
                      <p
                        className={`text-2xl font-black font-mono tracking-tight leading-none ${
                          rank === 1 ? "text-yellow-500" : "text-brand"
                        }`}
                      >
                        {entry.total_points}
                      </p>
                      {!!entry.total_penalties && entry.total_penalties > 0 && (
                        <p
                          className="text-[10px] text-red-400 font-bold uppercase tracking-wider mt-1 font-sans"
                          title="Total penalty points deducted"
                        >
                          -{entry.total_penalties} Penalty
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Details / Stats breakdown */}
                  <div className="mt-4 pt-4 border-t border-zinc-900/80">
                    {selectedRound === "Overall" ? (
                      <div className="space-y-2">
                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-extrabold font-sans">
                          Round Breakdown
                        </p>
                        <div className="flex gap-2 overflow-x-auto pb-1.5 mt-1 scrollbar-none">
                          {rounds
                            .filter((r) => r !== "Overall")
                            .map((roundName) => {
                              const res = entry.round_results[roundName];
                              return (
                                <div
                                  key={roundName}
                                  className="flex-shrink-0 px-3 py-2 bg-zinc-950/80 border border-zinc-900 rounded-lg min-w-[110px] text-center shadow-inner"
                                >
                                  <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-1 tracking-wider">
                                    {roundName}
                                  </span>
                                  {res ? (
                                    <div className="space-y-0.5 font-mono">
                                      <span className="text-yellow-500 font-extrabold text-xs block">
                                        #{res.placement} Place
                                      </span>
                                      <span className="text-zinc-300 text-[11px] block">
                                        {res.kills} Kills
                                      </span>
                                      {!!res.penalty_points && res.penalty_points > 0 && (
                                        <span className="text-[9px] text-red-400 font-bold block font-sans mt-0.5">
                                          -{res.penalty_points} Pts
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-zinc-700 text-xs font-bold block py-1">
                                      -
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 font-mono text-center">
                        <div className="px-3 py-2 bg-zinc-950/60 rounded-lg border border-zinc-900/80 shadow-inner">
                          <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-0.5 tracking-wider">
                            Placement
                          </span>
                          <span className="text-yellow-500 font-extrabold text-sm">
                            {entry.round_results[selectedRound]
                              ? `#${entry.round_results[selectedRound].placement}`
                              : "-"}
                          </span>
                        </div>
                        <div className="px-3 py-2 bg-zinc-950/60 rounded-lg border border-zinc-900/80 shadow-inner">
                          <span className="text-[9px] text-zinc-500 uppercase font-sans font-bold block mb-0.5 tracking-wider">
                            Kills
                          </span>
                          <span className="text-brand font-extrabold text-sm">
                            {entry.round_results[selectedRound]
                              ? entry.round_results[selectedRound].kills
                              : "-"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile Cutoff Divider */}
                {currentQualifyCutoff && rank === currentQualifyCutoff && (
                  <div className="my-3 py-1.5 px-3 rounded-lg bg-emerald-950/40 border border-emerald-500/40 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-emerald-400 font-bold uppercase tracking-wider">
                      ▲ Qualification Cutoff (Top {currentQualifyCutoff})
                    </span>
                    <span className="text-zinc-400 text-[10px]">Advance to Next Stage</span>
                  </div>
                )}
              </div>
              );
            })}
          </div>

          {/* Desktop Table View (rendered on tablet and desktop screens only) */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/40 glass-card">
            <table className="w-full min-w-[700px] text-left">
              <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-mono font-bold">
                <tr>
                  <th className="px-6 py-4 text-brand text-center w-20">Rank</th>
                  <th className="px-6 py-4">Team</th>
                  {selectedRound === "Overall" ? (
                    <>
                      {rounds
                        .filter((r) => r !== "Overall")
                        .map((roundName) => (
                          <th
                            key={roundName}
                            className="px-6 py-4 text-center border-l border-zinc-900/50 whitespace-nowrap"
                          >
                            {roundName}
                          </th>
                        ))}
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-4 text-center border-l border-zinc-900/50">Position</th>
                      <th className="px-6 py-4 text-center border-l border-zinc-900/50">Kills</th>
                    </>
                  )}
                  <th className="px-6 py-4 text-brand text-right border-l border-zinc-900/50 text-sm">
                    Total Pts
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm">
                {leaderboard.map((entry, index) => {
                  const rank = index + 1;
                  return (
                    <Fragment key={entry.id}>
                      <tr
                        className={`border-b border-zinc-900/50 transition-colors hover:bg-zinc-900/40 ${
                          entry.is_disqualified
                            ? "bg-red-950/20"
                            : rank === 1
                            ? "bg-yellow-500/[0.02]"
                            : ""
                        }`}
                      >
                      <td className="px-6 py-4 text-center font-bold">
                        {entry.is_disqualified ? (
                          <span className="text-red-400 font-extrabold text-xs">DQ</span>
                        ) : rank === 1 ? (
                          <Trophy className="h-5 w-5 text-yellow-500 mx-auto" />
                        ) : (
                          `#${rank}`
                        )}
                      </td>
                      <td className="px-6 py-4 font-sans font-bold text-zinc-200">
                        <div className="flex items-center gap-3">
                          {entry.logo_url ? (
                            <img
                              src={entry.logo_url}
                              alt={entry.team_name}
                              className="h-8 w-8 rounded-full border border-zinc-800 object-cover bg-zinc-900"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs text-zinc-400 font-bold border border-zinc-700">
                              {entry.team_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`tracking-wide text-sm block ${
                                  entry.is_disqualified ? "line-through text-zinc-500" : ""
                                }`}
                              >
                                {entry.team_name}
                              </span>
                              {entry.is_disqualified && (
                                <span
                                  className="bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase"
                                  title={entry.disqualification_reason || "Disqualified"}
                                >
                                  DQ
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-500 font-mono block">
                              ID: {entry.registration_id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {selectedRound === "Overall" ? (
                        <>
                          {rounds
                            .filter((r) => r !== "Overall")
                            .map((roundName) => {
                              const res = entry.round_results[roundName];
                              return (
                                <td
                                  key={roundName}
                                  className="px-6 py-4 text-center text-zinc-400 border-l border-zinc-900/40 whitespace-nowrap text-xs"
                                >
                                  {res ? (
                                    <div className="flex flex-col items-center">
                                      <span>
                                        #{res.placement} <span className="text-zinc-700 mx-1">|</span>{" "}
                                        {res.kills} Kills
                                      </span>
                                      {!!res.penalty_points && res.penalty_points > 0 && (
                                        <span
                                          className="text-[10px] text-red-400 font-bold bg-red-950/80 border border-red-900/50 px-2 py-0.5 rounded mt-1 font-sans"
                                          title={res.penalty_reason || "Penalty"}
                                        >
                                          -{res.penalty_points} Penalty
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-zinc-700">-</span>
                                  )}
                                </td>
                              );
                            })}
                        </>
                      ) : (
                        <>
                          <td className="px-6 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40 text-xs">
                            {entry.round_results[selectedRound]
                              ? `#${entry.round_results[selectedRound].placement}`
                              : "-"}
                          </td>
                          <td className="px-6 py-4 text-center text-zinc-300 font-bold border-l border-zinc-900/40 text-xs">
                            {entry.round_results[selectedRound] ? (
                              <div className="flex flex-col items-center">
                                <span>{entry.round_results[selectedRound].kills}</span>
                                {!!entry.round_results[selectedRound].penalty_points &&
                                  entry.round_results[selectedRound].penalty_points! > 0 && (
                                    <span className="text-[10px] text-red-400 font-bold bg-red-950/80 border border-red-900/50 px-2 py-0.5 rounded mt-1 font-sans">
                                      -{entry.round_results[selectedRound].penalty_points} Penalty
                                    </span>
                                  )}
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                        </>
                      )}

                      <td
                        className={`px-6 py-4 font-bold text-right border-l border-zinc-900/40 text-base ${
                          rank === 1
                            ? "text-yellow-500 bg-yellow-500/[0.05]"
                            : "text-brand bg-brand/[0.02]"
                        }`}
                      >
                        <div>{entry.total_points}</div>
                        {!!entry.total_penalties && entry.total_penalties > 0 && (
                          <div className="text-[10px] text-red-400 font-bold uppercase tracking-wider mt-1 font-sans">
                            -{entry.total_penalties} Penalty
                          </div>
                        )}
                      </td>
                    </tr>
                    {currentQualifyCutoff && rank === currentQualifyCutoff && (
                      <tr key={`cutoff-${rank}`} className="bg-emerald-950/40 border-y-2 border-emerald-500/50">
                        <td
                          colSpan={selectedRound === "Overall" ? 3 + rounds.filter((r) => r !== "Overall").length : 5}
                          className="px-6 py-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/30"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2">
                              ▲ Qualification Cutoff (Top {currentQualifyCutoff} Teams Advance)
                            </span>
                            <span className="text-[10px] text-zinc-400 font-sans font-normal">
                              Teams below this line are currently eliminated
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
