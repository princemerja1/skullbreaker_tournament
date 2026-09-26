"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Loader2, Sparkles } from "lucide-react";
import { generateTournamentMatch } from "@/app/actions/v2-admin";

interface CreateMatchFormProps {
  tournamentId: string;
  game: string;
  isMultipleDays: boolean;
  stages?: any[];
}

export function CreateMatchForm({ tournamentId, game, isMultipleDays, stages = [] }: CreateMatchFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [selectedStageId, setSelectedStageId] = useState<string>("");

  const selectedStage = stages.find((s) => s.id === selectedStageId);
  const availableGroups = selectedStage?.stage_groups || [];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      await generateTournamentMatch(formData);
      setToastMsg("🎮 New Match Created Successfully!");
      (e.target as HTMLFormElement).reset();
      setTimeout(() => setToastMsg(""), 3500);
    } catch (err) {
      console.error(err);
      setToastMsg("❌ Failed to create match!");
      setTimeout(() => setToastMsg(""), 3500);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-zinc-950/90 border border-brand/40 text-white px-5 py-3.5 rounded-xl shadow-[0_4px_30px_rgba(0,0,0,0.9),0_0_20px_rgba(244,63,94,0.2)] flex items-center gap-3 z-50 animate-in fade-in slide-in-from-bottom-5 backdrop-blur-xl">
          <Sparkles className="h-4 w-4 text-brand animate-pulse shrink-0" />
          <span className="font-bold text-sm tracking-wide">{toastMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="glass-card p-6 border border-zinc-800 sticky top-24 space-y-4">
        <h3 className="font-bold uppercase text-white tracking-widest border-b border-zinc-800 pb-2 mb-4">Create Round / Match</h3>
        <input type="hidden" name="tournament_id" value={tournamentId} />

        {stages.length > 0 && (
          <div className="grid grid-cols-2 gap-3 p-3 bg-zinc-900/60 rounded-lg border border-zinc-800">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-brand mb-1">Stage</label>
              <select
                name="stage_id"
                value={selectedStageId}
                onChange={(e) => setSelectedStageId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white focus:outline-none focus:border-brand font-sans"
              >
                <option value="">General / No Stage</option>
                {stages.map((stg) => (
                  <option key={stg.id} value={stg.id}>
                    Stage {stg.stage_order}: {stg.stage_name || `Stage ${stg.stage_order}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-brand mb-1">Group</label>
              <select
                name="stage_group_id"
                disabled={!selectedStageId || availableGroups.length === 0}
                className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-white focus:outline-none focus:border-brand font-sans disabled:opacity-40"
              >
                <option value="">All / Entire Stage</option>
                {availableGroups.map((grp: any) => (
                  <option key={grp.id} value={grp.id}>
                    {grp.group_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Round Name</label>
          <Input name="round_name" placeholder="e.g. Group A - Match 1" required />
        </div>
        
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Map Name</label>
          {game?.toLowerCase() === "bgmi" ? (
            <select 
              name="map_name" 
              required 
              className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-brand font-sans"
            >
              <option value="Erangel">Erangel</option>
              <option value="Miramar">Miramar</option>
              <option value="Sanhok">Sanhok</option>
              <option value="Vikendi">Vikendi</option>
              <option value="Karakin">Karakin</option>
              <option value="Rondo">Rondo</option>
              <option value="Nusa">Nusa</option>
            </select>
          ) : game?.toLowerCase() === "free fire" ? (
            <select 
              name="map_name" 
              required 
              className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-brand font-sans"
            >
              <option value="Bermuda">Bermuda</option>
              <option value="Purgatory">Purgatory</option>
              <option value="Kalahari">Kalahari</option>
              <option value="Alpine">Alpine</option>
              <option value="NexTerra">NexTerra</option>
              <option value="Solara">Solara</option>
            </select>
          ) : (
            <Input name="map_name" placeholder="e.g. Erangel, Ascent" required />
          )}
        </div>

        {isMultipleDays && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Day</label>
            <Input type="number" name="match_day" min="1" defaultValue="1" placeholder="e.g. 1" required />
          </div>
        )}
        
        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Scheduled Time</label>
          <Input type="datetime-local" name="scheduled_time" />
        </div>
        
        <Button 
          type="submit" 
          disabled={isSubmitting}
          className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider mt-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 mr-2" /> Create Match
            </>
          )}
        </Button>
      </form>
    </>
  );
}
