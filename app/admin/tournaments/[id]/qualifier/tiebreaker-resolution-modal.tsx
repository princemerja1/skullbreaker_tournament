"use client";

import React, { useState } from "react";
import { X, Scale, AlertTriangle, ShieldCheck, CheckCircle2 } from "lucide-react";
import { resolveCutoffTieAction } from "@/app/actions/stage-actions";

interface TiebreakerResolutionModalProps {
  stageGroupId: string;
  groupName: string;
  tournamentId: string;
  cutoffRank: number;
  tiedTeams: {
    team_id: string;
    team_name: string;
    total_points: number;
    total_kills: number;
    wwcd_count: number;
    best_match_score: number;
  }[];
  onResolved: () => void;
  onClose: () => void;
}

export function TiebreakerResolutionModal({
  stageGroupId,
  groupName,
  tournamentId,
  cutoffRank,
  tiedTeams = [],
  onResolved,
  onClose,
}: TiebreakerResolutionModalProps) {
  const [selectedAdvancingTeamId, setSelectedAdvancingTeamId] = useState<string>(
    tiedTeams[0]?.team_id || ""
  );
  const [method, setMethod] = useState<"rulebook_override" | "playoff_match" | "cutoff_expansion">(
    "rulebook_override"
  );
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdvancingTeamId) {
      setError("Please designate which team advances.");
      return;
    }
    if (!reason.trim()) {
      setError("A decision reason/rulebook reference is mandatory for the audit log.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const eliminatedTeamIds = tiedTeams
        .map((t) => t.team_id)
        .filter((id) => id !== selectedAdvancingTeamId);

      const res = await resolveCutoffTieAction({
        stageGroupId,
        tournamentId,
        advancingTeamId: selectedAdvancingTeamId,
        eliminatedTeamIds,
        method,
        reason: reason.trim(),
      });

      if (res.success) {
        onResolved();
      }
    } catch (err: any) {
      setError(err.message || "Failed to resolve cutoff tie");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-zinc-100">
                Resolve Cutoff Tie — {groupName}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Qualification Cutoff Rank: <span className="text-amber-400 font-mono">#{cutoffRank}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="px-6 py-3 bg-amber-950/40 border-b border-amber-900/60 text-amber-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            The automated 4-level tiebreaker cascade reached Level 5. A formal administrator determination is required to unblock stage progression.
          </span>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto text-xs">
          {error && (
            <div className="p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-200 text-xs">
              {error}
            </div>
          )}

          {/* Tied Teams Selection */}
          <div className="space-y-2">
            <label className="font-semibold uppercase tracking-wider text-zinc-400">
              Select Designated Advancing Team:
            </label>
            <div className="space-y-2">
              {tiedTeams.map((team) => (
                <label
                  key={team.team_id}
                  className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedAdvancingTeamId === team.team_id
                      ? "bg-amber-950/20 border-amber-500 ring-1 ring-amber-500/50"
                      : "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="advancingTeam"
                      value={team.team_id}
                      checked={selectedAdvancingTeamId === team.team_id}
                      onChange={(e) => setSelectedAdvancingTeamId(e.target.value)}
                      className="accent-amber-500 w-4 h-4"
                    />
                    <div>
                      <strong className="text-sm font-bold text-zinc-100">{team.team_name}</strong>
                      <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                        Pts: {team.total_points} • Kills: {team.total_kills} • WWCD: {team.wwcd_count} • Best: {team.best_match_score}
                      </div>
                    </div>
                  </div>
                  {selectedAdvancingTeamId === team.team_id && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                      ADVANCING
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Determination Method */}
          <div className="space-y-2">
            <label className="font-semibold uppercase tracking-wider text-zinc-400">
              Determination Method:
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as any)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-zinc-100 focus:outline-none focus:border-amber-500"
            >
              <option value="rulebook_override">Official Rulebook Clause / Head-to-Head Ruling</option>
              <option value="playoff_match">Playoff / Sudden Death Tiebreaker Match</option>
              <option value="cutoff_expansion">Coin Toss / Random Lot (Tournament Sanctioned)</option>
            </select>
          </div>

          {/* Audit Justification */}
          <div className="space-y-2">
            <label className="font-semibold uppercase tracking-wider text-zinc-400">
              Audit Justification / Rulebook Reference: <span className="text-red-400">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Decided via Rule 4.2: Team Soul defeated GodLike in head-to-head Match 2 placement."
              rows={3}
              required
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-zinc-100 focus:outline-none focus:border-amber-500 resize-none font-sans"
            />
            <p className="text-[11px] text-zinc-500">
              This statement will be permanently recorded in the immutable audit log with your admin identity.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/20 transition-all disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              {isSubmitting ? "Recording Decision..." : "Commit Tiebreaker Ruling"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
