"use client";

import React, { useState } from "react";
import { X, RefreshCw, CheckCircle2, AlertTriangle, Users } from "lucide-react";

interface GroupDrawPreviewProps {
  stageId: string;
  stageName: string;
  previewData: {
    groupsCount: number;
    teamsCount: number;
    distribution: {
      groupIndex: number;
      groupName: string;
      teamCount: number;
      teams: {
        teamId: string;
        seed: number;
        team_name: string;
        logo_url: string | null;
      }[];
    }[];
  };
  onApprove: () => Promise<void>;
  onRedo: () => Promise<void>;
  onClose: () => void;
}

export function GroupDrawPreviewModal({
  stageId,
  stageName,
  previewData,
  onApprove,
  onRedo,
  onClose,
}: GroupDrawPreviewProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedoing, setIsRedoing] = useState(false);

  const handleApprove = async () => {
    setIsSubmitting(true);
    try {
      await onApprove();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedo = async () => {
    setIsRedoing(true);
    try {
      await onRedo();
    } finally {
      setIsRedoing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[85vh] flex flex-col bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div>
            <h3 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-500" />
              Group Draw Preview — {stageName}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Review proposed group distributions before committing. Original registration slots will be preserved.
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

        {/* Groups Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {previewData.distribution.map((grp) => (
              <div
                key={grp.groupIndex}
                className="flex flex-col bg-zinc-900/40 border border-zinc-800/80 rounded-xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800">
                  <span className="font-bold text-sm text-zinc-200">{grp.groupName}</span>
                  <span className="text-xs font-mono text-zinc-400 px-2 py-0.5 rounded bg-zinc-800">
                    {grp.teams.length} teams
                  </span>
                </div>
                <div className="p-3 divide-y divide-zinc-800/50 space-y-1.5 flex-1">
                  {grp.teams.map((t, idx) => (
                    <div
                      key={t.teamId}
                      className="flex items-center justify-between pt-1.5 text-xs text-zinc-300"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="font-mono text-[10px] text-zinc-500 w-4">
                          {idx + 1}.
                        </span>
                        <span className="truncate font-medium">{t.team_name}</span>
                      </div>
                      <span className="font-mono text-[10px] text-zinc-500 bg-zinc-800/60 px-1.5 py-0.5 rounded">
                        Seed #{t.seed}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800 bg-zinc-900/40">
          <button
            type="button"
            onClick={handleRedo}
            disabled={isRedoing || isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-zinc-700 hover:bg-zinc-800 text-zinc-300 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRedoing ? "animate-spin" : ""}`} />
            Redo Shuffle
          </button>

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
              onClick={handleApprove}
              disabled={isSubmitting || isRedoing}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? "Committing..." : "Approve & Create Groups"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
