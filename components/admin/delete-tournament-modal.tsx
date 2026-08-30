"use client";

import { useState, useTransition } from "react";
import { Trash2, AlertTriangle, X, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteTournament } from "@/app/actions/v2-admin";

interface DeleteTournamentModalProps {
  tournamentId: string;
  tournamentName: string;
  verifiedCount?: number;
  triggerVariant?: "icon" | "button" | "danger-btn";
}

export function DeleteTournamentModal({
  tournamentId,
  tournamentName,
  verifiedCount = 0,
  triggerVariant = "button",
}: DeleteTournamentModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmName, setConfirmName] = useState("");
  const [forceDelete, setForceDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        if (forceDelete || verifiedCount === 0) {
          formData.append("force_delete", "true");
        }
        await deleteTournament(formData);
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
                This will permanently delete this tournament, associated matches, player statistics, and results.
              </p>
              {verifiedCount > 0 && (
                <p className="text-amber-400 font-semibold pt-1">
                  ⚠️ This tournament has {verifiedCount} verified team registrations.
                </p>
              )}
            </div>

            <form onSubmit={handleDelete} className="space-y-4">
              {verifiedCount > 0 && (
                <label className="flex items-start gap-2.5 p-3 bg-zinc-900 border border-zinc-800 rounded-lg cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={forceDelete}
                    onChange={(e) => setForceDelete(e.target.checked)}
                    className="mt-0.5 accent-red-500 h-4 w-4"
                  />
                  <span className="text-zinc-300">
                    I understand there are verified teams and want to force-delete this tournament.
                  </span>
                </label>
              )}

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
                    confirmName.trim().toLowerCase() !== tournamentName.trim().toLowerCase() ||
                    (verifiedCount > 0 && !forceDelete)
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
                      Delete Forever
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
