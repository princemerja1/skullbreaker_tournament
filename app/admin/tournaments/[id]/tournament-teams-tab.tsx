"use client";

import React, { useState, useMemo } from "react";
import { Filter, Users, ShieldCheck } from "lucide-react";
import { TeamDQAction } from "@/components/admin/team-dq-action";
import { PlayerDQAction } from "@/components/admin/player-dq-action";
import { VerifyPaymentAction } from "@/components/admin/verify-payment-action";
import { RealignSlotsAction } from "@/components/admin/realign-slots-action";

interface Player {
  id: string;
  tournament_team_id: string;
  player_name: string;
  is_substitute?: boolean;
  is_disqualified?: boolean;
}

interface StageGroupTeam {
  id: string;
  team_id: string;
  seed?: number | null;
}

interface StageGroup {
  id: string;
  stage_id: string;
  group_name: string;
  group_order: number;
  stage_group_teams?: StageGroupTeam[];
}

interface Stage {
  id: string;
  stage_name: string;
  stage_order: number;
  stage_groups?: StageGroup[];
}

interface Team {
  id: string;
  tournament_id: string;
  team_name: string;
  captain_name: string;
  whatsapp: string;
  room_slot?: number | null;
  payment_status: string;
  payment_screenshot_url?: string | null;
  is_disqualified?: boolean;
  disqualification_reason?: string | null;
  created_at?: string;
}

interface TournamentTeamsTabProps {
  tournament: {
    id: string;
    name: string;
    game: string;
  };
  teams: Team[];
  players?: Player[];
  stages?: Stage[];
}

export function TournamentTeamsTab({
  tournament,
  teams,
  players = [],
  stages = [],
}: TournamentTeamsTabProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>("all");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("all");

  const verifiedTeams = useMemo(
    () => teams.filter((t) => t.payment_status === "verified" && !t.is_disqualified),
    [teams]
  );

  // Available groups for currently selected stage
  const availableGroups = useMemo(() => {
    if (selectedStageId === "all") return [];
    const stage = stages.find((s) => s.id === selectedStageId);
    return stage?.stage_groups || [];
  }, [stages, selectedStageId]);

  // Handle stage change
  const handleStageChange = (newStageId: string) => {
    setSelectedStageId(newStageId);
    setSelectedGroupId("all");
  };

  // Map of teamId -> slot for selected stage/group
  const { filteredTeams, teamSlotMap } = useMemo(() => {
    const slotMap = new Map<string, number>();

    // If filtering by specific group
    if (selectedStageId !== "all" && selectedGroupId !== "all") {
      const stage = stages.find((s) => s.id === selectedStageId);
      const group = stage?.stage_groups?.find((g) => g.id === selectedGroupId);
      const groupTeamIds = new Set<string>();

      (group?.stage_group_teams || []).forEach((gt) => {
        groupTeamIds.add(gt.team_id);
        if (gt.seed != null) {
          slotMap.set(gt.team_id, gt.seed);
        }
      });

      const filtered = teams.filter((t) => groupTeamIds.has(t.id));
      // Sort by assigned group slot if available
      filtered.sort((a, b) => (slotMap.get(a.id) ?? 999) - (slotMap.get(b.id) ?? 999));
      return { filteredTeams: filtered, teamSlotMap: slotMap };
    }

    // If filtering by stage only (all groups in stage)
    if (selectedStageId !== "all" && selectedGroupId === "all") {
      const stage = stages.find((s) => s.id === selectedStageId);
      const stageTeamIds = new Set<string>();

      stage?.stage_groups?.forEach((g) => {
        (g.stage_group_teams || []).forEach((gt) => {
          stageTeamIds.add(gt.team_id);
          if (gt.seed != null) {
            slotMap.set(gt.team_id, gt.seed);
          }
        });
      });

      const filtered = teams.filter((t) => stageTeamIds.has(t.id));
      return { filteredTeams: filtered, teamSlotMap: slotMap };
    }

    // Default: all teams
    return { filteredTeams: teams, teamSlotMap: slotMap };
  }, [teams, stages, selectedStageId, selectedGroupId]);

  return (
    <div className="space-y-4">
      {/* Header Bar with Filters and Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 mr-1">
            <Filter className="w-3.5 h-3.5 text-brand" />
            <span>Filter:</span>
          </div>

          {/* Stage Selector */}
          <div className="flex items-center gap-1.5">
            <label className="text-xs text-zinc-500 font-sans">Stage</label>
            <select
              value={selectedStageId}
              onChange={(e) => handleStageChange(e.target.value)}
              className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-brand font-sans"
            >
              <option value="all">All Stages ({teams.length})</option>
              {stages.map((stage) => {
                const totalInStage = (stage.stage_groups || []).reduce(
                  (acc, g) => acc + (g.stage_group_teams?.length || 0),
                  0
                );
                return (
                  <option key={stage.id} value={stage.id}>
                    {stage.stage_name} ({totalInStage} teams)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Group Selector (active if stage selected) */}
          {selectedStageId !== "all" && (
            <div className="flex items-center gap-1.5 animate-in fade-in duration-200">
              <label className="text-xs text-zinc-500 font-sans">Group</label>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-brand font-sans"
              >
                <option value="all">All Groups in Stage</option>
                {availableGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.group_name} ({group.stage_group_teams?.length || 0} teams)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Filter summary badge */}
          <span className="text-[11px] font-mono text-zinc-400 bg-zinc-800/80 px-2 py-1 rounded border border-zinc-700/50">
            Showing <strong className="text-white">{filteredTeams.length}</strong> of {teams.length} teams
          </span>
        </div>

        {/* Action Button */}
        {verifiedTeams.length > 0 && selectedStageId === "all" && (
          <RealignSlotsAction tournamentId={tournament.id} />
        )}
      </div>

      {/* Teams Table */}
      <div className="glass-card border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase tracking-wider text-zinc-400 text-xs font-bold">
              <tr>
                <th className="px-6 py-4">Team</th>
                <th className="px-6 py-4">Captain</th>
                <th className="px-6 py-4 text-center">
                  {selectedGroupId !== "all" ? "Group Slot" : "Room Slot"}
                </th>
                <th className="px-6 py-4 text-center">WhatsApp</th>
                <th className="px-6 py-4 text-center">Status</th>
                <th className="px-6 py-4 text-center">Screenshot</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="font-sans text-sm divide-y divide-zinc-900/50">
              {filteredTeams.length > 0 ? (
                filteredTeams.map((team) => {
                  // Display group-specific seed if filtered by group/stage, fallback to team.room_slot
                  const displayedSlot = teamSlotMap.has(team.id)
                    ? teamSlotMap.get(team.id)
                    : team.room_slot;

                  return (
                    <tr
                      key={team.id}
                      className={`hover:bg-zinc-900/40 transition-colors group ${
                        team.is_disqualified ? "bg-red-950/10" : ""
                      }`}
                    >
                      <td className="px-6 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <p
                            className={`font-bold ${
                              team.is_disqualified
                                ? "line-through text-zinc-400"
                                : "text-white"
                            } mb-1`}
                          >
                            {team.team_name}
                          </p>
                          {team.is_disqualified && (
                            <span
                              className="inline-flex px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-red-500/20 text-red-400 border border-red-500/30 rounded"
                              title={team.disqualification_reason || "Disqualified"}
                            >
                              DQ
                            </span>
                          )}
                        </div>
                        {team.is_disqualified && team.disqualification_reason && (
                          <p className="text-[11px] text-red-400 font-sans italic mb-1">
                            Reason: {team.disqualification_reason}
                          </p>
                        )}
                        <div className="text-xs text-zinc-500 font-sans space-y-1 mt-2 border-l-2 border-zinc-800 pl-2">
                          <p className="text-brand font-bold uppercase tracking-wider mb-1">
                            Roster:
                          </p>
                          {players
                            ?.filter((p) => p.tournament_team_id === team.id)
                            .map((p) => (
                              <div key={p.id} className="flex items-center">
                                <span
                                  className={
                                    p.is_disqualified
                                      ? "line-through text-red-400 font-bold"
                                      : ""
                                  }
                                >
                                  • {p.player_name}{" "}
                                  {p.is_substitute ? (
                                    <span className="text-[10px] text-zinc-500 bg-zinc-800 px-1 rounded uppercase tracking-widest ml-1">
                                      Sub
                                    </span>
                                  ) : null}
                                </span>
                                <PlayerDQAction
                                  tournamentId={tournament.id}
                                  playerId={p.id}
                                  playerName={p.player_name}
                                  isDisqualified={!!p.is_disqualified}
                                />
                              </div>
                            ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-zinc-300 align-top">
                        {team.captain_name}
                      </td>
                      <td className="px-6 py-4 text-center align-top font-bold text-brand font-mono">
                        {displayedSlot ? `Slot ${displayedSlot}` : "-"}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300 font-mono text-xs align-top">
                        {team.whatsapp}
                      </td>
                      <td className="px-6 py-4 text-center align-top">
                        <span
                          className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${
                            team.is_disqualified
                              ? "bg-red-950/40 text-red-400 border-red-800/40"
                              : team.payment_status === "verified"
                              ? "bg-green-500/10 text-green-500 border-green-500/20"
                              : team.payment_status === "rejected"
                              ? "bg-red-500/10 text-red-500 border-red-500/20"
                              : "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                          }`}
                        >
                          {team.is_disqualified ? "DISQUALIFIED" : team.payment_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {team.payment_screenshot_url ? (
                          <a
                            href={team.payment_screenshot_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand hover:underline font-bold text-xs"
                          >
                            View
                          </a>
                        ) : (
                          <span className="text-zinc-600 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right align-top">
                        <div className="flex justify-end items-center gap-2">
                          {team.payment_status === "pending" && !team.is_disqualified && (
                            <VerifyPaymentAction teamId={team.id} />
                          )}

                          {/* Disqualify / Reinstate Button */}
                          <TeamDQAction
                            tournamentId={tournament.id}
                            teamId={team.id}
                            teamName={team.team_name}
                            isDisqualified={!!team.is_disqualified}
                            disqualificationReason={team.disqualification_reason}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-zinc-500 font-sans"
                  >
                    No teams match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
