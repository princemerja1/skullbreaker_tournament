"use client";

import { useState } from "react";
import type { TournamentStage, StageGroup, StageGroupTeam, StageType, SeedingMethod, StageStatus } from "@/types";
import {
  addTournamentStage,
  updateTournamentStage,
  deleteTournamentStage,
  generateStageGroups,
  updateStageStatus,
  updateStageGroupStatus,
  autoQualifyStageTeams,
  autoQualifySingleGroup,
  setTeamQualification,
  saveCurrentAsTemplate,
  autoDefineStagesAction,
  promoteQualifiedTeamsToNextStage,
  moveTeamBetweenGroups,
} from "@/app/actions/stage-actions";
import {
  Layers,
  Plus,
  Trash2,
  Settings,
  Shuffle,
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Save,
  HelpCircle,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPlacementPoints } from "@/lib/utils";

interface StagesPipelineAdminProps {
  tournamentId: string;
  tournamentName: string;
  stages: any[];
  verifiedTeamsCount: number;
  matchResults?: any[];
  matches?: any[];
}

export function StagesPipelineAdmin({
  tournamentId,
  tournamentName,
  stages = [],
  verifiedTeamsCount,
  matchResults = [],
  matches = [],
}: StagesPipelineAdminProps) {
  const [selectedStageId, setSelectedStageId] = useState<string>(stages[0]?.id || "");
  const [isAddingStage, setIsAddingStage] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [autoQualifyCount, setAutoQualifyCount] = useState<number>(4);

  const selectedStage = stages.find((s) => s.id === selectedStageId) || stages[0];

  const handleGenerateGroups = async (stageId: string) => {
    if (!confirm("This will generate groups and balance all eligible teams. Any existing groups in this stage will be replaced. Continue?")) {
      return;
    }
    setIsGenerating(true);
    try {
      await generateStageGroups(stageId, tournamentId);
    } catch (err: any) {
      alert(err.message || "Failed to generate groups");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteStage = async (stageId: string) => {
    if (!confirm("Are you sure you want to delete this stage? Associated groups will also be deleted.")) {
      return;
    }
    try {
      await deleteTournamentStage(stageId, tournamentId);
    } catch (err: any) {
      alert(err.message || "Failed to delete stage");
    }
  };

  const handleAutoQualify = async (stageId: string) => {
    if (!confirm(`Auto-qualify top ${autoQualifyCount} teams from each group based on current points?`)) {
      return;
    }
    try {
      await autoQualifyStageTeams(stageId, tournamentId, autoQualifyCount);
    } catch (err: any) {
      alert(err.message || "Failed to auto-qualify teams");
    }
  };

  const handlePromoteTeams = async (stageId: string) => {
    const stageGroups = selectedStage?.stage_groups || [];
    const groupCount = stageGroups.length;
    const countPerGroup = autoQualifyCount || selectedStage?.qualify_count || 4;
    const totalPromoting = countPerGroup * groupCount;

    if (!confirm(`This will qualify top ${countPerGroup} teams from each of the ${groupCount} groups (${totalPromoting} teams total) and promote them to the next stage with balanced groups. Continue?`)) {
      return;
    }
    setIsGenerating(true);
    try {
      const res = await promoteQualifiedTeamsToNextStage(stageId, tournamentId, { topNPerGroup: countPerGroup });
      alert(`🎉 Promoted ${res.promotedCount} teams (${countPerGroup} from each group) into "${res.nextStageName}" across ${res.groupsCreated} groups!`);
    } catch (err: any) {
      alert(err.message || "Failed to promote teams");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAutoDefineStages = async () => {
    if (verifiedTeamsCount === 0) {
      alert("No verified teams have registered yet to auto-define stages.");
      return;
    }
    if (!confirm(`Automatically define all qualifier stages based on the ${verifiedTeamsCount} verified teams? Any existing stages will be replaced with the calculated pipeline.`)) {
      return;
    }
    setIsGenerating(true);
    try {
      const res = await autoDefineStagesAction(tournamentId);
      alert(`Success! Generated ${res.stagesCreated} stages for ${res.teamCount} teams.`);
    } catch (err: any) {
      alert(err.message || "Failed to auto-define stages");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-zinc-950/60 border border-zinc-800">
        <div>
          <h2 className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-brand" /> Tournament Stage Pipeline
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Configure qualifier rounds, draw balanced groups, and advance winners toward Grand Finals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={isGenerating}
            onClick={handleAutoDefineStages}
            className="border-brand/40 bg-brand/10 hover:bg-brand/20 text-brand text-xs font-bold uppercase tracking-wider"
            title="Auto-calculate qualifier rounds and lobby stages based on verified team count"
          >
            <Wand2 className="h-3.5 w-3.5 mr-1" /> Auto-Define Stages ({verifiedTeamsCount} Teams)
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsSavingTemplate(!isSavingTemplate)}
            className="border-zinc-800 hover:border-brand/40 text-xs font-bold uppercase tracking-wider"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1 text-brand" /> Save as Template
          </Button>
          <Button
            size="sm"
            onClick={() => setIsAddingStage(true)}
            className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Stage
          </Button>
        </div>
      </div>

      {/* Save As Template Drawer/Form */}
      {isSavingTemplate && (
        <form
          action={async (fd) => {
            await saveCurrentAsTemplate(fd);
            setIsSavingTemplate(false);
          }}
          className="p-5 rounded-xl bg-zinc-900/80 border border-brand/30 space-y-4"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold uppercase text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand" /> Save Blueprint As Custom Template
            </h4>
            <button
              type="button"
              onClick={() => setIsSavingTemplate(false)}
              className="text-xs text-zinc-500 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Template Name</label>
              <Input name="name" placeholder="e.g. My Custom 4-Stage BGMI" required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Description</label>
              <Input name="description" placeholder="Short description..." />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Icon / Emoji</label>
              <Input name="icon" defaultValue="🏆" placeholder="🏆" />
            </div>
          </div>
          <Button type="submit" size="sm" className="bg-brand text-white font-bold text-xs uppercase tracking-wider">
            <Save className="h-3.5 w-3.5 mr-1" /> Save Template
          </Button>
        </form>
      )}

      {/* Add New Stage Form */}
      {isAddingStage && (
        <form
          action={async (fd) => {
            await addTournamentStage(fd);
            setIsAddingStage(false);
          }}
          className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-4"
        >
          <input type="hidden" name="tournament_id" value={tournamentId} />
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold uppercase text-white">Add Tournament Stage</h4>
            <button
              type="button"
              onClick={() => setIsAddingStage(false)}
              className="text-xs text-zinc-500 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Stage Name</label>
              <Input name="stage_name" placeholder="e.g. Qualifier Round 1" required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Stage Type</label>
              <select
                name="stage_type"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-xs text-white"
              >
                <option value="qualifier">Qualifier</option>
                <option value="semifinal">Semi-Finals</option>
                <option value="final">Grand Finals</option>
                <option value="survival">Survival Stage</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Teams Per Group</label>
              <Input type="number" name="teams_per_group" defaultValue="16" min="2" max="100" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Qualify Count / Group</label>
              <Input type="number" name="qualify_count" placeholder="e.g. 4 (null for Finals)" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Seeding Method</label>
              <select
                name="seeding_method"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 text-xs text-white"
              >
                <option value="random">Random Draw (Fisher-Yates)</option>
                <option value="serpentine">Serpentine (Snake Draft Seeding)</option>
                <option value="manual">Manual Seeding</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1">Stage WhatsApp Group Link</label>
              <Input name="whatsapp_group_link" placeholder="https://chat.whatsapp.com/..." />
            </div>
          </div>
          <Button type="submit" size="sm" className="bg-brand text-white font-bold text-xs uppercase tracking-wider">
            Create Stage
          </Button>
        </form>
      )}

      {/* Stage Progression Breadcrumb / Cards */}
      {stages.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-zinc-950/40 border border-dashed border-zinc-800">
          <Layers className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
          <p className="text-sm font-bold text-zinc-300">No Stages Created Yet</p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            Click &quot;Add Stage&quot; to build your first qualifier round, or save time by applying a template when creating tournaments.
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <Button
              size="sm"
              variant="outline"
              disabled={isGenerating}
              onClick={handleAutoDefineStages}
              className="border-brand/40 bg-brand/10 hover:bg-brand/20 text-brand text-xs font-bold uppercase tracking-wider"
            >
              <Wand2 className="h-3.5 w-3.5 mr-1" /> Auto-Define for {verifiedTeamsCount} Teams
            </Button>
            <Button
              size="sm"
              onClick={() => setIsAddingStage(true)}
              className="bg-brand text-white text-xs font-bold uppercase tracking-wider"
            >
              <Plus className="h-3.5 w-3.5 mr-1" /> Add Stage 1
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
          {stages.map((stage, idx) => {
            const isSelected = stage.id === (selectedStage?.id || stages[0]?.id);
            const groupCount = stage.stage_groups?.length || 0;
            const teamsAssigned = stage.stage_groups?.reduce(
              (acc: number, g: any) => acc + (g.stage_group_teams?.length || 0),
              0
            ) || 0;

            return (
              <div key={stage.id} className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`p-4 rounded-xl text-left border transition-all min-w-[200px] ${
                    isSelected
                      ? "bg-zinc-900 border-brand shadow-lg shadow-brand/10 ring-1 ring-brand"
                      : "bg-zinc-950/80 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
                      Stage {stage.stage_order}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        stage.status === "completed"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : stage.status === "ongoing"
                          ? "bg-blue-500/20 text-blue-400"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {stage.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-white truncate">{stage.stage_name}</p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {groupCount} Groups • {teamsAssigned} Teams
                  </p>
                </button>
                {idx < stages.length - 1 && (
                  <ChevronRight className="h-5 w-5 text-zinc-600 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Stage View (Groups & Teams) */}
      {selectedStage && (
        <div className="p-6 rounded-xl bg-zinc-950 border border-zinc-800 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold uppercase text-white tracking-wider">
                  {selectedStage.stage_name}
                </h3>
                <span className="text-xs uppercase font-mono px-2 py-0.5 rounded bg-brand/10 text-brand border border-brand/20">
                  {selectedStage.stage_type}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1 font-sans">
                Max {selectedStage.teams_per_group} teams/group • Seeding: {selectedStage.seeding_method} •{" "}
                {selectedStage.qualify_count ? `Top ${selectedStage.qualify_count} advance` : "Final Round"}
              </p>
            </div>

            {/* Action buttons for this stage */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Stage Status Selector */}
              <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-lg">
                <span className="text-[10px] uppercase font-mono text-zinc-400">Status:</span>
                <select
                  value={selectedStage.status || "pending"}
                  disabled={isGenerating}
                  onChange={async (e) => {
                    const nextStatus = e.target.value as StageStatus;
                    if (nextStatus === "completed") {
                      if (!confirm("Marking this stage as 'COMPLETED' will automatically advance qualified teams to the next stage, randomize group assignments, and award byes where applicable. Proceed?")) {
                        return;
                      }
                    }
                    setIsGenerating(true);
                    try {
                      await updateStageStatus(selectedStage.id, tournamentId, nextStatus);
                    } catch (err: any) {
                      alert(err.message || "Failed to update stage status");
                    } finally {
                      setIsGenerating(false);
                    }
                  }}
                  className={`bg-zinc-950 border border-zinc-800 rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-brand ${
                    selectedStage.status === "completed"
                      ? "text-emerald-400"
                      : selectedStage.status === "ongoing"
                      ? "text-blue-400"
                      : "text-zinc-400"
                  }`}
                >
                  <option value="pending">Pending</option>
                  <option value="group_draw">Group Draw</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed ✓</option>
                </select>
              </div>

              <Button
                size="sm"
                variant="outline"
                disabled={isGenerating}
                onClick={() => handleGenerateGroups(selectedStage.id)}
                className="border-zinc-800 hover:border-brand/40 text-xs font-bold uppercase tracking-wider"
              >
                <Shuffle className="h-3.5 w-3.5 mr-1 text-brand" />
                {selectedStage.stage_groups?.length > 0 ? "Re-Draw Groups" : "Draw Groups"}
              </Button>

              {selectedStage.qualify_count && (
                <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-lg">
                  <Input
                    type="number"
                    value={autoQualifyCount}
                    onChange={(e) => setAutoQualifyCount(parseInt(e.target.value) || 1)}
                    className="w-14 h-7 text-xs text-center p-1 bg-zinc-950 border-zinc-800"
                    min="1"
                    max="16"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleAutoQualify(selectedStage.id)}
                    className="h-7 text-xs font-bold uppercase text-zinc-300 hover:text-white"
                  >
                    Auto-Qualify
                  </Button>
                </div>
              )}

              {/* Promote to Next Stage Button */}
              {stages.some((s) => s.stage_order > selectedStage.stage_order) && (
                <Button
                  size="sm"
                  disabled={isGenerating}
                  onClick={() => handlePromoteTeams(selectedStage.id)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider"
                >
                  <Trophy className="h-3.5 w-3.5 mr-1" />
                  Promote to Next Stage →
                </Button>
              )}

              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDeleteStage(selectedStage.id)}
                className="text-red-400 hover:text-red-300 hover:bg-red-950/20 text-xs"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Groups Grid */}
          {!selectedStage.stage_groups || selectedStage.stage_groups.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-zinc-900/50 border border-dashed border-zinc-800">
              <Shuffle className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-zinc-300">No Groups Drawn Yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                {selectedStage.stage_order === 1
                  ? `There are ${verifiedTeamsCount} verified teams ready to be grouped.`
                  : "Teams qualifying from the previous stage will be seeded here."}
              </p>
              <Button
                size="sm"
                onClick={() => handleGenerateGroups(selectedStage.id)}
                className="mt-4 bg-brand text-white text-xs font-bold uppercase tracking-wider"
              >
                <Shuffle className="h-3.5 w-3.5 mr-1" /> Run Group Draw Engine
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedStage.stage_groups.map((group: any) => {
                const teams = group.stage_group_teams || [];

                return (
                  <div
                    key={group.id}
                    className="rounded-xl bg-zinc-900/70 border border-zinc-800 overflow-hidden flex flex-col"
                  >
                    {/* Group Header */}
                    <div className="px-4 py-3 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${
                          group.stage_group_teams?.some((t: any) => t.is_qualified)
                            ? "bg-emerald-500"
                            : "bg-brand"
                        }`} />
                        <h4 className="text-sm font-bold uppercase text-white tracking-wider">
                          {group.group_name}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                          group.stage_group_teams?.some((t: any) => t.is_qualified)
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-zinc-800 text-zinc-400 border-zinc-700"
                        }`}>
                          {group.stage_group_teams?.some((t: any) => t.is_qualified) ? "Decided" : "In Progress"}
                        </span>
                        {selectedStage.qualify_count && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title={`Auto-Qualify top ${selectedStage.qualify_count} teams in ${group.group_name}`}
                            onClick={async () => {
                              if (!confirm(`Auto-qualify top ${selectedStage.qualify_count} teams for ${group.group_name}?`)) return;
                              await autoQualifySingleGroup(group.id, tournamentId, selectedStage.qualify_count);
                            }}
                            className="h-6 px-1.5 text-[10px] font-bold uppercase text-brand hover:text-white hover:bg-brand/20"
                          >
                            Qualify Top {selectedStage.qualify_count}
                          </Button>
                        )}
                        <span className="text-[11px] font-mono text-zinc-400">
                          {teams.length} Teams
                        </span>
                      </div>
                    </div>

                    {/* Team List in Group */}
                    <div className="p-3 divide-y divide-zinc-800/60 max-h-[360px] overflow-y-auto">
                      {teams.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-4">No teams assigned</p>
                      ) : (() => {
                        // Calculate real-time match points for teams in this stage/group
                        const stageMatchIds = new Set(
                          (matches || [])
                            .filter((m: any) => !m.stage_id || m.stage_id === selectedStage.id)
                            .map((m: any) => m.id)
                        );

                        const teamStatsMap = new Map<string, { totalPoints: number; totalKills: number; placementPoints: number }>();
                        teams.forEach((gt: any) => {
                          const tId = gt.team_id || gt.tournament_teams?.id;
                          if (tId) {
                            // Seed default from database totals if available
                            teamStatsMap.set(tId, {
                              totalPoints: gt.total_points || 0,
                              totalKills: gt.total_kills || 0,
                              placementPoints: 0,
                            });
                          }
                        });

                        (matchResults || []).forEach((res: any) => {
                          if (stageMatchIds.size > 0 && !stageMatchIds.has(res.match_id)) return;
                          const stats = teamStatsMap.get(res.team_id);
                          if (stats) {
                            stats.totalPoints += res.points || 0;
                            stats.totalKills += res.kills || 0;
                            stats.placementPoints += getPlacementPoints(res.placement || 0);
                          }
                        });

                        // Sort teams in this group exactly as the leaderboard does
                        const sortedTeams = [...teams].sort((a: any, b: any) => {
                          const aId = a.team_id || a.tournament_teams?.id;
                          const bId = b.team_id || b.tournament_teams?.id;
                          const aStats = teamStatsMap.get(aId) || { totalPoints: 0, totalKills: 0, placementPoints: 0 };
                          const bStats = teamStatsMap.get(bId) || { totalPoints: 0, totalKills: 0, placementPoints: 0 };

                          const aDQ = !!a.tournament_teams?.is_disqualified;
                          const bDQ = !!b.tournament_teams?.is_disqualified;
                          if (aDQ && !bDQ) return 1;
                          if (!aDQ && bDQ) return -1;

                          if (bStats.totalPoints !== aStats.totalPoints) return bStats.totalPoints - aStats.totalPoints;
                          if (bStats.placementPoints !== aStats.placementPoints) return bStats.placementPoints - aStats.placementPoints;
                          if (bStats.totalKills !== aStats.totalKills) return bStats.totalKills - aStats.totalKills;

                          // Fallback to seed or name
                          return (a.seed || 0) - (b.seed || 0);
                        });

                        return sortedTeams.map((gt: any, tIdx: number) => {
                          const tourneyTeam = gt.tournament_teams;
                          const isQualified = gt.is_qualified;
                          const hasBye = !!gt.is_bye;
                          const tId = gt.team_id || tourneyTeam?.id;
                          const stats = teamStatsMap.get(tId);

                          return (
                            <div
                              key={gt.id}
                              className="py-2 flex items-center justify-between text-xs font-sans gap-2"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <span className={`text-[10px] font-mono w-5 font-bold ${
                                  tIdx === 0 ? "text-yellow-400" : tIdx === 1 ? "text-zinc-300" : tIdx === 2 ? "text-amber-600" : "text-zinc-500"
                                }`}>
                                  #{tIdx + 1}
                                </span>
                                {gt.seed && (
                                  <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded bg-brand/10 text-brand border border-brand/20 shrink-0">
                                    Slot {gt.seed}
                                  </span>
                                )}
                                <span
                                  className={`truncate font-bold ${
                                    isQualified === true
                                      ? "text-emerald-400"
                                      : isQualified === false
                                      ? "text-zinc-500 line-through"
                                      : "text-zinc-200"
                                  }`}
                                >
                                  {tourneyTeam?.team_name || "Unknown Team"}
                                </span>
                                {hasBye && (
                                  <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold uppercase rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                                    BYE
                                  </span>
                                )}
                                {stats && stats.totalPoints > 0 && (
                                  <span className="text-[10px] font-mono text-brand font-bold">
                                    {stats.totalPoints} pts
                                  </span>
                                )}
                              </div>

                              {/* Group rebalance / move dropdown */}
                              {selectedStage.stage_groups.length > 1 && (
                                <select
                                  value={group.id}
                                  onChange={async (e) => {
                                    const targetGroupId = e.target.value;
                                    if (targetGroupId === group.id) return;
                                    await moveTeamBetweenGroups({
                                      stageGroupTeamId: gt.id,
                                      targetGroupId,
                                      tournamentId,
                                    });
                                  }}
                                  className="bg-zinc-950 border border-zinc-800 rounded px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-white focus:outline-none focus:border-brand font-mono"
                                  title="Move team to another group"
                                >
                                  {selectedStage.stage_groups.map((otherG: any) => (
                                    <option key={otherG.id} value={otherG.id}>
                                      → {otherG.group_name}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {/* Qualification status badge / button */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title="Mark Qualified"
                                  onClick={async () => {
                                    await setTeamQualification({
                                      stageGroupTeamId: gt.id,
                                      isQualified: isQualified === true ? null : true,
                                      tournamentId,
                                    });
                                  }}
                                  className={`p-1 rounded hover:bg-zinc-800 transition-colors ${
                                    isQualified === true ? "text-emerald-400" : "text-zinc-600 hover:text-emerald-400"
                                  }`}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  title="Mark Eliminated"
                                  onClick={async () => {
                                    await setTeamQualification({
                                      stageGroupTeamId: gt.id,
                                      isQualified: isQualified === false ? null : false,
                                      tournamentId,
                                    });
                                  }}
                                  className={`p-1 rounded hover:bg-zinc-800 transition-colors ${
                                    isQualified === false ? "text-red-400" : "text-zinc-600 hover:text-red-400"
                                  }`}
                                >
                                  <XCircle className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
