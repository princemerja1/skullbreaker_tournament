"use client";

import { useState, useTransition } from "react";
import { Trash2, AlertTriangle, X, Loader2, ShieldAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteOrgTournament } from "@/app/actions/org-admin";

interface OrgDeleteTournamentModalProps {
  tournamentId: string;
  tournamentName: string;
  orgSlug: string;
  verifiedCount?: number;
  triggerVariant?: "icon" | "button" | "danger-btn";
}

export function OrgDeleteTournamentModal({
  tournamentId,
  tournamentName,
  orgSlug,
  verifiedCount = 0,
  triggerVariant = "button",
}: OrgDeleteTournamentModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const hasVerifiedTeams = verifiedCount > 0;

  const handleDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmName.trim().toLowerCase() !== tournamentName.trim().toLowerCase()) {
      setErrorMsg(`Please type "${tournamentName}" accurately to confirm.`);
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("tournament_id", tournamentId);
        formData.append("org_slug", orgSlug);
        await deleteOrgTournament(formData);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to delete tournament.");
      }
    });
  };

  return (
    <>
      {triggerVariant === "icon" ? (
        <Button
          onClick={() => setIsOpen(true)}
          variant="outline"
          size="sm"
          className="h-8 w-8 p-0 border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-900/50 hover:text-white"
          title="Delete Tournament"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      ) : triggerVariant === "danger-btn" ? (
        <Button
          onClick={() => setIsOpen(true)}
          variant="destructive"
          size="sm"
          className="bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider text-xs gap-1.5"
        >
          <Trash2 className="h-4 w-4" /> Delete Tournament
        </Button>
      ) : (
        <Button
          onClick={() => setIsOpen(true)}
          variant="outline"
          size="sm"
          className="border-red-900/50 bg-zinc-900 text-red-400 hover:bg-red-950/40 hover:text-white font-bold uppercase tracking-wider text-xs gap-1.5"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </Button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in text-left font-sans">
          <div className="relative w-full max-w-md bg-zinc-950 border border-red-900/50 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold uppercase tracking-wider text-white">
                    Delete Tournament
                  </h2>
                  <p className="text-xs text-zinc-400 font-mono truncate max-w-[240px]">
                    {tournamentName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                disabled={isPending}
                className="text-zinc-500 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-lg text-xs text-red-300 space-y-1.5">
              <p className="font-bold uppercase tracking-wider flex items-center gap-1.5 text-red-400">
                <AlertTriangle className="h-4 w-4" /> Irreversible Action
              </p>
              <p className="text-zinc-300">
                This will delete the tournament and refund <strong>1 tournament credit</strong> back to your organization wallet.
              </p>
              {hasVerifiedTeams && (
                <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded text-amber-300 text-xs">
                  ⚠️ <strong>Cannot delete:</strong> This tournament has {verifiedCount} verified team(s). You must reject or delete registered teams first before deleting the tournament.
                </div>
              )}
            </div>

            <form onSubmit={handleDelete} className="space-y-4">
              {!hasVerifiedTeams && (
                <div className="space-y-1.5">
                  <label className="text-xs text-zinc-400 font-sans block">
                    Type <strong className="text-white font-mono">{tournamentName}</strong> to confirm:
                  </label>
                  <input
                    type="text"
                    value={confirmName}
                    onChange={(e) => setConfirmName(e.target.value)}
                    placeholder={tournamentName}
                    required
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 font-mono"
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
                  onClick={() => setIsOpen(false)}
                  disabled={isPending}
                  className="border-zinc-800 bg-zinc-900 text-zinc-300 text-xs font-bold uppercase"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    isPending ||
                    hasVerifiedTeams ||
                    confirmName.trim().toLowerCase() !== tournamentName.trim().toLowerCase()
                  }
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Delete & Refund 1 Credit
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
