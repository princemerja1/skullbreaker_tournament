"use client";

import { useState, useTransition } from "react";
import { ShieldAlert, RotateCcw, Check, X, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DisqualifyModal } from "@/components/admin/ban-modal";
import { reinstateTeam } from "@/app/actions/v2-admin";

interface TeamDQActionProps {
  tournamentId: string;
  teamId: string;
  teamName: string;
  isDisqualified: boolean;
  disqualificationReason?: string | null;
}

export function TeamDQAction({
  tournamentId,
  teamId,
  teamName,
  isDisqualified,
  disqualificationReason,
}: TeamDQActionProps) {
  const [isDQModalOpen, setIsDQModalOpen] = useState(false);
  const [isReinstateModalOpen, setIsReinstateModalOpen] = useState(false);
  const [liftGlobalBans, setLiftGlobalBans] = useState(true);
  const [isPending, startTransition] = useTransition();

  const handleReinstateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("tournamentId", tournamentId);
        formData.append("teamId", teamId);
        formData.append("liftGlobalBans", liftGlobalBans ? "true" : "false");
        await reinstateTeam(formData);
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
          title={`Disqualified: ${disqualificationReason || "Rule Violation"}. Click to Undisqualify / Reinstate.`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reinstate / Unban</span>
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
      <DisqualifyModal
        isOpen={isDQModalOpen}
        onClose={() => setIsDQModalOpen(false)}
        tournamentId={tournamentId}
        teamId={teamId}
        teamName={teamName}
      />

      {/* Reinstate / Undisqualify Confirmation Modal */}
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
                    Reinstate / Undisqualify Team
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
                This action restores tournament eligibility for <strong className="text-white">{teamName}</strong> and clears their disqualified status.
              </p>

              <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-lg">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={liftGlobalBans}
                    onChange={(e) => setLiftGlobalBans(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-green-500 rounded border-zinc-700 bg-zinc-950"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-white uppercase tracking-wider block">
                      Also Lift Associated Global Bans
                    </span>
                    <span className="text-zinc-400 block mt-0.5">
                      Automatically unbans User Account, WhatsApp Number, Team Name, and Player IGNs in the platform blacklist.
                    </span>
                  </div>
                </label>
              </div>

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
                  {isPending ? "Reinstating..." : "Confirm Reinstate / Unban"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
