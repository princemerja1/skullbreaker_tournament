"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Loader2 } from "lucide-react";
import { generateOrgTournamentMatch } from "@/app/actions/org-admin";

interface CreateMatchFormProps {
  tournamentId: string;
  game: string;
  isMultipleDays: boolean;
}

export function OrgCreateMatchForm({ tournamentId, game, isMultipleDays }: CreateMatchFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      await generateOrgTournamentMatch(formData);
      setToastMsg("🎮 New Match Created Successfully!");
      (e.target as HTMLFormElement).reset();
      setTimeout(() => setToastMsg(""), 3500);
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Failed to create match");
      setToastMsg("❌ Failed to create match!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4">
      {toastMsg && (
        <div className="p-3 bg-brand/10 border border-brand/30 text-brand text-xs font-bold font-mono rounded-lg">
          {toastMsg}
        </div>
      )}

      <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
        <Plus className="h-4 w-4 text-brand" /> Add Match / Round
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="tournament_id" value={tournamentId} />

        {isMultipleDays && (
          <div>
            <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Match Day</label>
            <Input
              type="number"
              name="match_day"
              defaultValue={1}
              min={1}
              required
              className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
            />
          </div>
        )}

        <div>
          <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Round Name *</label>
          <Input
            name="round_name"
            placeholder="e.g. Match 1 / Semi Finals"
            required
            className="bg-zinc-950 border-zinc-800 text-white text-xs"
          />
        </div>

        <div>
          <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Map Name *</label>
          <Input
            name="map_name"
            placeholder="e.g. Erangel / Bermuda"
            required
            className="bg-zinc-950 border-zinc-800 text-white text-xs"
          />
        </div>

        <div>
          <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Scheduled Time (Optional)</label>
          <Input
            type="datetime-local"
            name="scheduled_time"
            className="bg-zinc-950 border-zinc-800 text-white text-xs"
          />
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider gap-2"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Create Match
        </Button>
      </form>
    </div>
  );
}
