"use client";

import React, { useState, useTransition, useMemo } from "react";
import {
  Layers,
  Plus,
  Play,
  CheckCircle2,
  Trash2,
  Users,
  Settings2,
  ArrowRight,
  RefreshCw,
  Eye,
  Sliders,
  AlertTriangle,
  Gamepad2,
  ShieldAlert,
  Sparkles,
  Trophy,
} from "lucide-react";
import { StageType, SeedingMethod, StageStatus, TournamentStatus } from "@/types";
import {
  addTournamentStage,
  updateStageStatus,
  deleteTournamentStage,
  previewGroupDraw,
  generateStageGroups,
  previewAdvancement,
  promoteQualifiedTeamsToNextStage,
  recalculateStageGroupScores,
} from "@/app/actions/stage-actions";
import { resolveCockpitState, MatchData } from "@/lib/cockpit-state-resolver";
import { GroupDrawPreviewModal } from "./group-draw-preview";
import { AdvancementPreviewModal } from "./advancement-preview";
import { ExceptionCenter } from "./exception-center";
import { EmbeddedScorekeeper } from "./embedded-scorekeeper";
import { TiebreakerResolutionModal } from "./tiebreaker-resolution-modal";

interface GroupTeamInfo {
  id: string;
  team_id: string;
  seed: number | null;
  total_points: number;
  total_kills: number;
  wwcd_count?: number;
  best_match_score?: number;
  is_qualified: boolean | null;
  is_disqualified?: boolean;
  team_name?: string;
  logo_url?: string | null;
}

interface GroupInfo {
  id: string;
  group_name: string;
  group_order: number;
  teams: GroupTeamInfo[];
}

interface StageInfo {
  id: string;
  stage_order: number;
  stage_name: string;
  stage_type: StageType;
  status: StageStatus;
  teams_per_group: number;
  qualify_count: number | null;
  seeding_method: SeedingMethod;
  points_carry_forward: boolean;
  groups: GroupInfo[];
}

interface StagePipelineEditorProps {
  tournamentId: string;
  tournamentName: string;
  tournamentStatus?: TournamentStatus;
  verifiedTeamsCount?: number;
  initialStages: StageInfo[];
  initialMatches?: MatchData[];
  pointSystem?: any;
  players?: any[];
  initialMatchResults?: any[];
  initialPlayerResults?: any[];
}

export function StagePipelineEditor({
  tournamentId,
  tournamentName,
  tournamentStatus = "ongoing",
  verifiedTeamsCount = 0,
  initialStages,
  initialMatches = [],
  pointSystem,
  players = [],
  initialMatchResults = [],
  initialPlayerResults = [],
}: StagePipelineEditorProps) {
  const [stages, setStages] = useState<StageInfo[]>(initialStages || []);
  const [matches, setMatches] = useState<MatchData[]>(initialMatches);
  const [selectedStageId, setSelectedStageId] = useState<string>(
    initialStages[0]?.id || ""
  );
  const [activeTab, setActiveTab] = useState<"groups" | "scorekeeper">("groups");
  const [isPending, startTransition] = useTransition();

  // Modals state
  const [drawPreview, setDrawPreview] = useState<{
    stageId: string;
    stageName: string;
    data: any;
  } | null>(null);

  const [advancementPreview, setAdvancementPreview] = useState<{
    stageId: string;
    stageName: string;
    data: any;
  } | null>(null);

  const [tiebreakerModal, setTiebreakerModal] = useState<{
    stageGroupId: string;
    groupName: string;
    cutoffRank: number;
    tiedTeams: any[];
  } | null>(null);

  // Add stage form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStageName, setNewStageName] = useState("");
  const [newStageType, setNewStageType] = useState<StageType>("qualifier");
  const [newTeamsPerGroup, setNewTeamsPerGroup] = useState(16);
  const [newQualifyCount, setNewQualifyCount] = useState<number | "">(4);
  const [newSeedingMethod, setNewSeedingMethod] = useState<SeedingMethod>("random");
  const [newCarryForward, setNewCarryForward] = useState(false);

  // 1. Authoritative Cockpit State Calculation
  const cockpitState = useMemo(() => {
    return resolveCockpitState({
      tournament: {
        id: tournamentId,
        name: tournamentName,
        status: tournamentStatus,
        verified_teams_count: verifiedTeamsCount,
      },
      stages: stages as any,
      matches,
      selectedStageId,
    });
  }, [tournamentId, tournamentName, tournamentStatus, verifiedTeamsCount, stages, matches, selectedStageId]);

  const selectedStage = stages.find((s) => s.id === selectedStageId) || stages[0];
  const stageMatches = matches.filter((m) => m.stage_id === selectedStage?.id);

  // Handlers
  const handleOpenDrawPreview = async (stageId: string, stageName: string) => {
    startTransition(async () => {
      try {
        const res = await previewGroupDraw(stageId, tournamentId);
        if (res.success && res.distribution) {
          setDrawPreview({
            stageId,
            stageName,
            data: {
              groupsCount: res.groupsCount,
              teamsCount: res.teamsCount,
              distribution: res.distribution,
            },
          });
        }
      } catch (err: any) {
        alert(err.message || "Failed to calculate group preview");
      }
    });
  };

  const handleConfirmDraw = async () => {
    if (!drawPreview) return;
    try {
      await generateStageGroups(drawPreview.stageId, tournamentId);
      setDrawPreview(null);
      window.location.reload();
    } catch (err: any) {
      alert(err.message || "Failed to commit group draw");
    }
  };

  const handleOpenAdvancementPreview = async (stageId: string, stageName: string) => {
    startTransition(async () => {
      try {
        const res = await previewAdvancement(stageId, tournamentId);
        if (res.success) {
          setAdvancementPreview({
            stageId,
            stageName,
            data: res,
          });
        }
      } catch (err: any) {
        alert(err.message || "Failed to calculate advancement preview");
      }
    });
  };

  const handleConfirmAdvancement = async () => {
    if (!advancementPreview) return;
    try {
      const res = await promoteQualifiedTeamsToNextStage(
        advancementPreview.stageId,
        tournamentId,
        { topNPerGroup: advancementPreview.data.qualify_count }
      );
      if (res.success) {
        setAdvancementPreview(null);
        window.location.reload();
      }
    } catch (err: any) {
      alert(err.message || "Failed to commit advancement promotion");
    }
  };

  const handleRecalculateScores = async (groupId: string) => {
    startTransition(async () => {
      try {
        await recalculateStageGroupScores(groupId, tournamentId);
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to recalculate scores");
      }
    });
  };

  const handleAddStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageName.trim()) return;

    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.append("tournament_id", tournamentId);
        fd.append("stage_name", newStageName.trim());
        fd.append("stage_type", newStageType);
        fd.append("teams_per_group", newTeamsPerGroup.toString());
        if (newQualifyCount !== "") {
          fd.append("qualify_count", newQualifyCount.toString());
        }
        fd.append("seeding_method", newSeedingMethod);
        fd.append("points_carry_forward", newCarryForward ? "true" : "false");

        await addTournamentStage(fd);
        setShowAddModal(false);
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to add stage");
      }
    });
  };

  const handleDeleteStage = async (stageId: string) => {
    if (!confirm("Are you sure you want to delete this stage? Groups and assignments will be removed.")) return;
    startTransition(async () => {
      try {
        await deleteTournamentStage(stageId, tournamentId);
        window.location.reload();
      } catch (err: any) {
        alert(err.message || "Failed to delete stage");
      }
    });
  };

  const handleNextActionClick = () => {
    const act = cockpitState.nextAction;
    if (act.actionTarget === "draw" && selectedStage) {
      handleOpenDrawPreview(selectedStage.id, selectedStage.stage_name);
    } else if (act.actionTarget === "advancement" && selectedStage) {
      handleOpenAdvancementPreview(selectedStage.id, selectedStage.stage_name);
    } else if (act.actionTarget === "scorekeeper") {
      setActiveTab("scorekeeper");
    } else if (act.actionTarget === "tiebreak") {
      // Find the group with the tie
      const blocker = cockpitState.blockers.find((b) => b.type === "CUTOFF_TIE");
      if (blocker?.entityId) {
        const grp = selectedStage?.groups?.find((g) => g.id === blocker.entityId);
        if (grp) {
          setTiebreakerModal({
            stageGroupId: grp.id,
            groupName: grp.group_name,
            cutoffRank: selectedStage.qualify_count || 4,
            tiedTeams: grp.teams.map((t) => ({
              team_id: t.team_id,
              team_name: t.team_name || "Unknown",
              total_points: t.total_points,
              total_kills: t.total_kills,
              wwcd_count: t.wwcd_count || 0,
              best_match_score: t.best_match_score || 0,
            })),
          });
        }
      }
    }
  };

  const handleExceptionActionClick = (target: string, entityId?: string) => {
    if (target === "draw" && selectedStage) {
      handleOpenDrawPreview(selectedStage.id, selectedStage.stage_name);
    } else if (target === "scorekeeper") {
      setActiveTab("scorekeeper");
    } else if (target === "tiebreak" && entityId) {
      const grp = selectedStage?.groups?.find((g) => g.id === entityId);
      if (grp) {
        setTiebreakerModal({
          stageGroupId: grp.id,
          groupName: grp.group_name,
          cutoffRank: selectedStage.qualify_count || 4,
          tiedTeams: grp.teams.map((t) => ({
            team_id: t.team_id,
            team_name: t.team_name || "Unknown",
            total_points: t.total_points,
            total_kills: t.total_kills,
            wwcd_count: t.wwcd_count || 0,
            best_match_score: t.best_match_score || 0,
          })),
        });
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. DYNAMIC NEXT ACTION BANNER */}
      <div
        className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          cockpitState.nextAction.urgency === "critical"
            ? "bg-red-950/40 border-red-800 shadow-xl shadow-red-950/30"
            : cockpitState.nextAction.urgency === "warning"
            ? "bg-amber-950/40 border-amber-800 shadow-xl shadow-amber-950/20"
            : "bg-gradient-to-r from-amber-950/20 via-zinc-900/60 to-zinc-900/80 border-amber-500/40 shadow-xl shadow-amber-500/5"
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              NEXT RECOMMENDED ACTION
            </span>
            <span className="text-xs text-zinc-400">
              Stage {cockpitState.activeStageOrder}: {cockpitState.activeStageName}
            </span>
          </div>
          <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            {cockpitState.nextAction.title}
          </h2>
          <p className="text-xs text-zinc-300 max-w-2xl">
            {cockpitState.nextAction.description}
          </p>
        </div>

        <button
          type="button"
          onClick={handleNextActionClick}
          disabled={isPending}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-lg shrink-0 cursor-pointer ${
            cockpitState.nextAction.urgency === "critical"
              ? "bg-red-500 hover:bg-red-400 text-white shadow-red-500/20"
              : "bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          {cockpitState.nextAction.buttonText}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 2. OPERATIONAL EXCEPTION CENTER */}
      <ExceptionCenter
        blockers={cockpitState.blockers}
        warnings={cockpitState.warnings}
        infoAlerts={cockpitState.infoAlerts}
        onActionClick={handleExceptionActionClick}
      />

      {/* 3. OPERATIONAL STAGE RAIL */}
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-500" />
            <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
              Stage Progression Rail
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-black transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Stage
          </button>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
          {cockpitState.stagesProgress.map((prog, idx) => {
            const isSelected = prog.stageId === selectedStageId;
            const isDone = prog.status === "completed";
            const isLive = prog.status === "ongoing";

            return (
              <React.Fragment key={prog.stageId}>
                <button
                  type="button"
                  onClick={() => setSelectedStageId(prog.stageId)}
                  className={`flex flex-col text-left p-4 rounded-xl border transition-all cursor-pointer min-w-[220px] ${
                    isSelected
                      ? "bg-zinc-900 border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/50"
                      : "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-zinc-500 font-mono mb-1">
                    <span>STAGE {prog.stageOrder}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        isDone
                          ? "bg-emerald-950 text-emerald-400 border border-emerald-800/80"
                          : isLive
                          ? "bg-amber-950 text-amber-400 border border-amber-800/80 animate-pulse"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {prog.status}
                    </span>
                  </div>

                  <strong className="text-sm font-bold text-zinc-200 truncate">
                    {prog.stageName}
                  </strong>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-2 font-mono">
                    <span>{prog.totalGroups} Grps • {prog.totalTeams} Teams</span>
                    <span className={prog.completedMatches === prog.totalMatches && prog.totalMatches > 0 ? "text-emerald-400" : ""}>
                      {prog.completedMatches}/{prog.totalMatches} Matches
                    </span>
                  </div>
                </button>

                {idx < cockpitState.stagesProgress.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-zinc-600 shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 4. WORKSPACE TABS (GROUPS & STANDINGS vs SCOREKEEPER) */}
      {selectedStage && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("groups")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === "groups"
                    ? "bg-zinc-800 text-white border border-zinc-700 shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Users className="w-4 h-4 text-amber-400" />
                Roster, Groups & Standings
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("scorekeeper")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  activeTab === "scorekeeper"
                    ? "bg-zinc-800 text-white border border-zinc-700 shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Gamepad2 className="w-4 h-4 text-amber-400" />
                Live Scorekeeper Console ({stageMatches.length} Matches)
              </button>
            </div>

            {/* Quick Actions Header */}
            <div className="flex items-center gap-2">
              {selectedStage.status === "pending" && (
                <button
                  type="button"
                  onClick={() => handleOpenDrawPreview(selectedStage.id, selectedStage.stage_name)}
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black transition-colors"
                >
                  <Users className="w-3.5 h-3.5" />
                  Draw Groups
                </button>
              )}

              {selectedStage.status === "ongoing" && (
                <>
                  <button
                    type="button"
                    onClick={() => handleOpenAdvancementPreview(selectedStage.id, selectedStage.stage_name)}
                    disabled={isPending}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Complete & Promote
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDrawPreview(selectedStage.id, selectedStage.stage_name)}
                    disabled={isPending}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-700 hover:bg-zinc-800 text-zinc-300 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Re-Draw
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => handleDeleteStage(selectedStage.id)}
                disabled={isPending}
                className="p-1.5 rounded-xl text-red-400 hover:bg-red-950/40 border border-transparent hover:border-red-900/60 transition-colors"
                title="Delete Stage"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* TAB CONTENT */}
          {activeTab === "scorekeeper" ? (
            <EmbeddedScorekeeper
              tournamentId={tournamentId}
              stageId={selectedStage.id}
              stageName={selectedStage.stage_name}
              matches={stageMatches as any}
              groups={selectedStage.groups.map((g) => ({
                id: g.id,
                group_name: g.group_name,
                teams: g.teams.map((t) => ({
                  team_id: t.team_id,
                  team_name: t.team_name || "Unknown Team",
                  logo_url: t.logo_url,
                  is_disqualified: t.is_disqualified,
                })),
              }))}
              pointSystem={pointSystem}
              players={players}
              initialMatchResults={initialMatchResults}
              initialPlayerResults={initialPlayerResults}
              onScoresSaved={() => window.location.reload()}
            />
          ) : (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-6">
              {/* Groups List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Groups & Standings ({selectedStage.groups?.length || 0})
                  </h4>
                  <span className="text-xs font-mono text-zinc-500">
                    Cutoff: Top {selectedStage.qualify_count || "All"} Advance
                  </span>
                </div>

                {(!selectedStage.groups || selectedStage.groups.length === 0) ? (
                  <div className="p-10 text-center bg-zinc-900/20 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-xs">
                    No groups drawn for this stage yet. Click &quot;Draw Groups&quot; above to shuffle and assign teams.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedStage.groups.map((group) => (
                      <div
                        key={group.id}
                        className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl overflow-hidden flex flex-col"
                      >
                        <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800">
                          <span className="font-bold text-sm text-zinc-200">{group.group_name}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRecalculateScores(group.id)}
                              disabled={isPending}
                              className="text-[11px] text-zinc-400 hover:text-amber-400 flex items-center gap-1 transition-colors"
                              title="Recalculate Group Standings"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Recalc
                            </button>
                            <span className="text-xs text-zinc-500 font-mono">
                              ({group.teams?.length || 0} teams)
                            </span>
                          </div>
                        </div>

                        <div className="p-3 flex-1 overflow-y-auto max-h-[350px]">
                          {(!group.teams || group.teams.length === 0) ? (
                            <p className="text-xs text-zinc-500 italic p-2">No teams assigned</p>
                          ) : (
                            <div className="divide-y divide-zinc-800/50">
                              {group.teams.map((t, idx) => {
                                const isCutoff =
                                  selectedStage.qualify_count &&
                                  idx + 1 === selectedStage.qualify_count;

                                return (
                                  <React.Fragment key={t.id}>
                                    <div className="py-2 px-1 flex items-center justify-between text-xs hover:bg-zinc-800/20 transition-colors">
                                      <div className="flex items-center gap-2 truncate">
                                        <span className="text-[10px] font-mono text-zinc-500 w-4">
                                          #{idx + 1}
                                        </span>
                                        <span className="font-medium text-zinc-300 truncate">
                                          {t.team_name}
                                        </span>
                                        {t.is_disqualified && (
                                          <span className="text-[9px] font-mono text-red-400 bg-red-950/60 px-1.5 py-0.5 rounded border border-red-800">
                                            DQ
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2.5 font-mono text-zinc-400 text-[11px] shrink-0">
                                        <span>
                                          <strong className="text-zinc-200">{t.total_points}</strong> pts
                                        </span>
                                        <span>{t.total_kills}k</span>
                                        {t.wwcd_count ? (
                                          <span className="text-amber-400 font-bold">{t.wwcd_count}W</span>
                                        ) : null}
                                      </div>
                                    </div>
                                    {isCutoff && (
                                      <div className="border-b-2 border-dashed border-amber-500/40 my-1 relative flex justify-end">
                                        <span className="text-[9px] font-mono text-amber-400 bg-black px-1 -mt-2">
                                          CUTOFF LINE (Top {selectedStage.qualify_count})
                                        </span>
                                      </div>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Stage Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <form
            onSubmit={handleAddStage}
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100">Add Tournament Stage</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-zinc-400 mb-1">Stage Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Round of 64"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Stage Type</label>
                  <select
                    value={newStageType}
                    onChange={(e) => setNewStageType(e.target.value as StageType)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 outline-none"
                  >
                    <option value="qualifier">Qualifier</option>
                    <option value="semifinal">Semi-Final</option>
                    <option value="final">Final</option>
                    <option value="survival">Survival</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1">Teams Per Group</label>
                  <input
                    type="number"
                    min={2}
                    max={25}
                    value={newTeamsPerGroup}
                    onChange={(e) => setNewTeamsPerGroup(parseInt(e.target.value) || 16)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Qualify Count</label>
                  <input
                    type="number"
                    min={1}
                    value={newQualifyCount}
                    onChange={(e) =>
                      setNewQualifyCount(e.target.value === "" ? "" : parseInt(e.target.value))
                    }
                    placeholder="e.g. 4"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1">Seeding Method</label>
                  <select
                    value={newSeedingMethod}
                    onChange={(e) => setNewSeedingMethod(e.target.value as SeedingMethod)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-100 outline-none"
                  >
                    <option value="random">Random</option>
                    <option value="serpentine">Serpentine (Snake)</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="carryForwardCheck"
                  checked={newCarryForward}
                  onChange={(e) => setNewCarryForward(e.target.checked)}
                  className="rounded border-zinc-700 text-amber-500"
                />
                <label htmlFor="carryForwardCheck" className="text-zinc-300">
                  Carry points forward to next stage
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/20"
              >
                Create Stage
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Draw Preview Modal */}
      {drawPreview && (
        <GroupDrawPreviewModal
          stageId={drawPreview.stageId}
          stageName={drawPreview.stageName}
          previewData={drawPreview.data}
          onApprove={handleConfirmDraw}
          onRedo={async () => handleOpenDrawPreview(drawPreview.stageId, drawPreview.stageName)}
          onClose={() => setDrawPreview(null)}
        />
      )}

      {/* Advancement Preview Modal */}
      {advancementPreview && (
        <AdvancementPreviewModal
          stageId={advancementPreview.stageId}
          stageName={advancementPreview.stageName}
          previewData={advancementPreview.data}
          onConfirm={handleConfirmAdvancement}
          onClose={() => setAdvancementPreview(null)}
        />
      )}

      {/* Cutoff Tiebreaker Resolution Modal */}
      {tiebreakerModal && (
        <TiebreakerResolutionModal
          stageGroupId={tiebreakerModal.stageGroupId}
          groupName={tiebreakerModal.groupName}
          tournamentId={tournamentId}
          cutoffRank={tiebreakerModal.cutoffRank}
          tiedTeams={tiebreakerModal.tiedTeams}
          onResolved={() => {
            setTiebreakerModal(null);
            window.location.reload();
          }}
          onClose={() => setTiebreakerModal(null)}
        />
      )}
    </div>
  );
}
