"use client";

import { useState, useTransition } from "react";
import { ShieldAlert, RotateCcw, X, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { disqualifyOrgTeam, reinstateOrgTeam } from "@/app/actions/org-admin";

const REASON_PRESETS = [
  "Cheating / Hacks / Unfair Advantage",
  "Toxic Behavior / Harassment / Misconduct",
  "Unauthorized Roster Change / Ringing",
  "No Show / Failure to Join Match Room",
  "Incorrect In-Game Name (IGN) Submitted",
  "Custom Reason",
];

interface OrgTeamDQActionProps {
  tournamentId: string;
  teamId: string;
  teamName: string;
  isDisqualified: boolean;
  disqualificationReason?: string | null;
}

export function OrgTeamDQAction({
  tournamentId,
  teamId,
  teamName,
  isDisqualified,
  disqualificationReason,
}: OrgTeamDQActionProps) {
  const [isDQModalOpen, setIsDQModalOpen] = useState(false);
  const [isReinstateModalOpen, setIsReinstateModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [selectedPreset, setSelectedPreset] = useState(REASON_PRESETS[0]);
  const [customReason, setCustomReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDQSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const finalReason =
      selectedPreset === "Custom Reason"
        ? customReason.trim()
        : selectedPreset;

    if (!finalReason) {
      setErrorMsg("Please provide a reason for disqualification.");
      return;
    }

    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("team_id", teamId);
        formData.append("tournament_id", tournamentId);
        formData.append("reason", finalReason);
        await disqualifyOrgTeam(formData);
        setIsDQModalOpen(false);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to disqualify team");
      }
    });
  };

  const handleReinstateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("team_id", teamId);
        formData.append("tournament_id", tournamentId);
        await reinstateOrgTeam(formData);
        setIsReinstateModalOpen(false);
      } catch (err: any) {
        alert("Failed to reinstate team: " + err?.message);
      }
    });
  };

  return (
    <>
      {isDisqualified ? (
        <Button
          onClick={() => setIsReinstateModalOpen(true)}
          disabled={isPending}
          variant="outline"
          size="sm"
          className="h-8 px-2.5 border-green-800/40 bg-green-950/20 text-green-400 hover:bg-green-900/40 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
          title={`Disqualified: ${disqualificationReason || "Rule Violation"}. Click to Reinstate.`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reinstate</span>
        </Button>
      ) : (
        <Button
          onClick={() => setIsDQModalOpen(true)}
          variant="outline"
          size="sm"
          className="h-8 px-2 border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-900/40 hover:text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
          title="Disqualify Team"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>DQ</span>
        </Button>
      )}

      {/* Disqualify Modal */}
      {isDQModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in text-left">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold uppercase tracking-wider text-white">
                    Disqualify Team
                  </h2>
                  <p className="text-xs text-zinc-400 font-mono">
                    Team: <span className="text-white font-bold">{teamName}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDQModalOpen(false)}
                disabled={isPending}
                className="text-zinc-500 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleDQSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">Reason</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {REASON_PRESETS.map((preset) => (
                    <label
                      key={preset}
                      className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all text-xs ${
                        selectedPreset === preset
                          ? "border-red-500/40 bg-red-950/20 text-white"
                          : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="reason_preset"
                        value={preset}
                        checked={selectedPreset === preset}
                        onChange={() => setSelectedPreset(preset)}
                        className="accent-red-500 h-3 w-3"
                      />
                      <span>{preset}</span>
                    </label>
                  ))}
                </div>
              </div>

              {selectedPreset === "Custom Reason" && (
                <div>
                  <textarea
                    placeholder="Enter custom reason..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    rows={2}
                    className="w-full rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white p-3 focus:border-red-500 font-sans"
                  />
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-red-400 font-mono">{errorMsg}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDQModalOpen(false)}
                  disabled={isPending}
                  className="border-zinc-800 bg-zinc-900 text-zinc-300 text-xs font-bold uppercase"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Disqualifying...
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-4 w-4" />
                      Confirm Disqualify
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reinstate Confirmation Modal */}
      {isReinstateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in text-left">
          <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-500/10 border border-green-500/20 rounded-lg text-green-500">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold uppercase tracking-wider text-white">
                    Reinstate Team
                  </h2>
                  <p className="text-xs text-zinc-400 font-mono">
                    Team: <span className="text-white font-bold">{teamName}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsReinstateModalOpen(false)}
                disabled={isPending}
                className="text-zinc-500 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReinstateSubmit} className="space-y-4">
              <p className="text-xs text-zinc-300 font-sans leading-relaxed">
                This restores tournament eligibility for <strong className="text-white">{teamName}</strong> and clears the disqualified status.
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsReinstateModalOpen(false)}
                  disabled={isPending}
                  className="border-zinc-800 bg-zinc-900 text-zinc-300 text-xs font-bold uppercase"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-green-600 hover:bg-green-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isPending ? "Reinstating..." : "Confirm Reinstate"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
