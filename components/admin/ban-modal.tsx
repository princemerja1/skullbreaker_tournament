"use client";

import { useState, useTransition } from "react";
import { ShieldAlert, AlertTriangle, X, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { disqualifyTeam } from "@/app/actions/v2-admin";

interface DisqualifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: string;
  teamId: string;
  teamName: string;
}

const REASON_PRESETS = [
  "Cheating / Hacks / Unfair Advantage",
  "Toxic Behavior / Harassment / Misconduct",
  "Unauthorized Roster Change / Ringing",
  "No Show / Failure to Join Match Room",
  "Incorrect In-Game Name (IGN) Submitted",
  "Custom Reason",
];

export function DisqualifyModal({
  isOpen,
  onClose,
  tournamentId,
  teamId,
  teamName,
}: DisqualifyModalProps) {
  const [isPending, startTransition] = useTransition();
  const [selectedPreset, setSelectedPreset] = useState(REASON_PRESETS[0]);
  const [customReason, setCustomReason] = useState("");
  const [escalateBan, setEscalateBan] = useState(false);
  const [banType, setBanType] = useState<"permanent" | "temporary">("permanent");
  const [durationDays, setDurationDays] = useState(30);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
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
        formData.append("tournamentId", tournamentId);
        formData.append("teamId", teamId);
        formData.append("reason", finalReason);
        formData.append("escalateBan", escalateBan ? "true" : "false");
        formData.append("banType", banType);
        formData.append("durationDays", durationDays.toString());
        if (evidenceUrl) formData.append("evidenceUrl", evidenceUrl);

        await disqualifyTeam(formData);
        onClose();
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to disqualify team");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold uppercase tracking-wider text-white">
                Disqualify Team
              </h2>
              <p className="text-xs text-zinc-400 font-mono">
                Team: <span className="text-white font-bold">{teamName}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isPending}
            className="p-1 text-zinc-500 hover:text-white rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold rounded-lg flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Reason Selector */}
          <div>
            <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Disqualification Reason
            </Label>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="mt-1.5 w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand font-medium"
            >
              {REASON_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
            </select>
          </div>

          {selectedPreset === "Custom Reason" && (
            <div>
              <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Specify Reason
              </Label>
              <Input
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Describe the violation in detail..."
                className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-sm"
                required
              />
            </div>
          )}

          <div>
            <Label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Evidence Link (Optional)
            </Label>
            <Input
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="https://drive.google.com/... or screenshot URL"
              className="mt-1.5 bg-zinc-900 border-zinc-800 text-white text-sm"
            />
          </div>

          {/* Escalate to Global Ban Checkbox */}
          <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-lg space-y-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="escalateBan"
                checked={escalateBan}
                onChange={(e) => setEscalateBan(e.target.checked)}
                className="mt-1 h-4 w-4 accent-red-500 rounded border-zinc-700 bg-zinc-950"
              />
              <label htmlFor="escalateBan" className="text-xs leading-relaxed cursor-pointer select-none">
                <span className="font-bold text-white uppercase tracking-wider block">
                  Escalate to Global Platform Ban
                </span>
                <span className="text-zinc-400 block mt-0.5">
                  Blacklists the Team Name, User Account, WhatsApp Number, and Player IGNs from registering in future tournaments.
                </span>
              </label>
            </div>

            {escalateBan && (
              <div className="pt-3 border-t border-zinc-800/60 space-y-3 pl-7 animate-in fade-in">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Ban Scope
                    </Label>
                    <select
                      value={banType}
                      onChange={(e) => setBanType(e.target.value as any)}
                      className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="permanent">Permanent (Lifetime)</option>
                      <option value="temporary">Temporary (Days)</option>
                    </select>
                  </div>

                  {banType === "temporary" && (
                    <div>
                      <Label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Duration (Days)
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        max={3650}
                        value={durationDays}
                        onChange={(e) => setDurationDays(parseInt(e.target.value) || 30)}
                        className="mt-1 bg-zinc-950 border-zinc-800 text-white text-xs h-8"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
              className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 text-xs font-bold uppercase"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Disqualifying...
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  Disqualify Team
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
