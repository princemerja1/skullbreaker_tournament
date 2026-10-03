"use client";

import React, { useState } from "react";
import { X, CheckCircle2, AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { QualificationBadge } from "@/components/tournaments/qualification-badge";

interface AdvancementPreviewProps {
  stageId: string;
  stageName: string;
  previewData: {
    from_stage_name: string;
    to_stage_name: string | null;
    qualify_count: number;
    points_carry_forward: boolean;
    total_teams: number;
    target_groups_count: number;
    teams_to_promote: {
      team_id: string;
      team_name: string;
      origin_group_name: string;
      rank: number;
      points: number;
      kills: number;
      wwcd: number;
      carry_forward_applied: boolean;
    }[];
    groups: {
      group_id: string;
      group_name: string;
      cutoff_ties: { rank: number; reason: string }[];
      standings: {
        id: string;
        team_id: string;
        team_name?: string;
        qualification_rank: number | null;
        total_points: number;
        total_kills: number;
        wwcd_count: number;
        is_qualified: boolean | null;
        is_disqualified?: boolean;
        is_wildcard: boolean;
      }[];
    }[];
  };
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function AdvancementPreviewModal({
  stageId,
  stageName,
  previewData,
  onConfirm,
  onClose,
}: AdvancementPreviewProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasTies = previewData.groups.some((g) => g.cutoff_ties.length > 0);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[85vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div>
            <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              Advancement Preview — {stageName}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Confirm which teams qualify before completing the stage.{" "}
              {previewData.points_carry_forward ? (
                <span className="text-amber-400 font-medium">Points carry-forward is ENABLED.</span>
              ) : (
                <span className="text-zinc-500">Points reset for the next stage.</span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tie Warning Banner if present */}
        {hasTies && (
          <div className="flex items-center gap-3 px-6 py-3 bg-amber-950/60 border-b border-amber-800/80 text-amber-300 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              <strong>Warning:</strong> One or more groups have tied standings across all tiebreaker levels at the qualification cutoff line.
            </span>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-6">
            {previewData.groups.map((group) => (
              <div
                key={group.group_id}
                className="bg-zinc-900/40 border border-zinc-800/80 rounded-xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800">
                  <span className="font-bold text-sm text-zinc-200">{group.group_name}</span>
                  <span className="text-xs text-zinc-400">
                    Cutoff: Top {previewData.qualify_count}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-950/40 text-zinc-400 border-b border-zinc-800/60">
                      <tr>
                        <th className="py-2 px-3 font-medium">Rank</th>
                        <th className="py-2 px-3 font-medium">Team</th>
                        <th className="py-2 px-3 font-medium text-right">Pts</th>
                        <th className="py-2 px-3 font-medium text-right">Kills</th>
                        <th className="py-2 px-3 font-medium text-right">WWCD</th>
                        <th className="py-2 px-3 font-medium text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/40 font-mono">
                      {group.standings.map((t, idx) => {
                        const isCutoffLine = idx + 1 === previewData.qualify_count;
                        return (
                          <tr
                            key={t.id}
                            className={`hover:bg-zinc-800/30 transition-colors ${
                              isCutoffLine ? "border-b-2 border-emerald-500/60" : ""
                            }`}
                          >
                            <td className="py-2 px-3 text-zinc-400">#{t.qualification_rank || idx + 1}</td>
                            <td className="py-2 px-3 font-sans font-medium text-zinc-200">
                              {t.team_name || "Unknown Team"}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-amber-400">
                              {t.total_points}
                            </td>
                            <td className="py-2 px-3 text-right text-zinc-300">{t.total_kills}</td>
                            <td className="py-2 px-3 text-right text-zinc-400">{t.wwcd_count}</td>
                            <td className="py-2 px-3 text-center">
                              <QualificationBadge
                                rank={t.qualification_rank || idx + 1}
                                cutoff={previewData.qualify_count}
                                isQualified={(t.qualification_rank || idx + 1) <= previewData.qualify_count && !t.is_disqualified}
                                isDisqualified={t.is_disqualified || false}
                                isWildcard={t.is_wildcard}
                                compact
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800 bg-zinc-900/40">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5">
            <span>Advancing {previewData.total_teams} teams into</span>
            <strong className="text-zinc-200 font-semibold">{previewData.to_stage_name || "Next Stage"}</strong>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Promoting..." : "Confirm & Complete Stage"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
