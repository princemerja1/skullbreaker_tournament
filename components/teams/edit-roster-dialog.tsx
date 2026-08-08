"use client";

import { useState } from "react";
import { User, Loader2, Save, X, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTeamRoster } from "@/app/actions/profile";

interface Player {
  id?: string;
  player_name: string;
  is_substitute: boolean;
}

interface EditRosterDialogProps {
  teamId: string;
  teamName: string;
  tournamentName?: string;
  userId: string;
  userEmail?: string;
  players: Player[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditRosterDialog({
  teamId,
  teamName,
  tournamentName,
  userId,
  userEmail,
  players: initialPlayers,
  isOpen,
  onClose,
  onSuccess,
}: EditRosterDialogProps) {
  const [mainPlayers, setMainPlayers] = useState<Player[]>(() => {
    const existing = initialPlayers.filter((p) => !p.is_substitute);
    const padded = [...existing];
    while (padded.length < 4) {
      padded.push({ player_name: "", is_substitute: false });
    }
    return padded;
  });

  const [substitute, setSubstitute] = useState<Player>(() => {
    const sub = initialPlayers.find((p) => p.is_substitute);
    return sub || { player_name: "", is_substitute: true };
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleMainPlayerChange = (index: number, value: string) => {
    setMainPlayers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], player_name: value };
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const filledMain = mainPlayers.filter((p) => p.player_name.trim().length > 0);
    if (filledMain.length === 0) {
      setError("Please provide at least 1 main player name.");
      return;
    }

    setLoading(true);

    try {
      const allPlayersToUpdate = [...mainPlayers, substitute];
      const res = await updateTeamRoster(teamId, userId, userEmail, allPlayersToUpdate);

      if (!res.success) {
        setError(res.error || "Failed to update roster.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div>
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2 font-orbitron">
              <User className="h-5 w-5 text-brand" /> Edit Squad Roster
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Team: <span className="text-white font-semibold">{teamName}</span>
              {tournamentName && <span className="text-zinc-500"> • {tournamentName}</span>}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-red-400 text-xs font-medium">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-xl flex items-center gap-2 text-green-400 text-xs font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Roster updated successfully!</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            <p className="text-[11px] font-bold uppercase text-zinc-400 tracking-wider">Starting Roster</p>
            {mainPlayers.map((player, idx) => (
              <div key={idx} className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                  Player {idx + 1} {idx === 0 && <span className="text-brand">(Captain)</span>}
                </label>
                <Input
                  value={player.player_name}
                  onChange={(e) => handleMainPlayerChange(idx, e.target.value)}
                  placeholder={`Enter Player ${idx + 1} Name`}
                  disabled={loading}
                  className="bg-zinc-900/60 border-zinc-800 text-white focus:border-brand text-xs sm:text-sm"
                />
              </div>
            ))}

            <div className="pt-2 space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                Substitute Player <span className="text-zinc-600 font-normal">(Optional)</span>
              </label>
              <Input
                value={substitute.player_name}
                onChange={(e) => setSubstitute({ ...substitute, player_name: e.target.value })}
                placeholder="Enter Substitute Player Name"
                disabled={loading}
                className="bg-zinc-900/60 border-zinc-800 text-white focus:border-brand text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="border-zinc-800 text-zinc-300 hover:text-white text-xs uppercase font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-brand text-white font-bold uppercase text-xs tracking-wider px-5 py-2 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" /> Save Roster
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
