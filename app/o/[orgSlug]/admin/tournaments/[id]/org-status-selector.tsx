"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updateOrgTournamentStatus } from "@/app/actions/org-admin";
import { RefreshCw, Save } from "lucide-react";

export function OrgTournamentStatusSelector({ 
  tournamentId, 
  currentStatus,
}: { 
  tournamentId: string; 
  currentStatus: string;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const handleSubmitStatus = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    try {
      await updateOrgTournamentStatus(formData);
      setToastMsg("✅ Status updated!");
      setTimeout(() => setToastMsg(""), 3000);
    } catch (err: any) {
      console.error("Failed to update status:", err);
      alert(err?.message || "Failed to update status.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative">
      {toastMsg && (
        <div className="absolute -top-10 right-0 bg-emerald-500 text-white font-bold text-xs px-3 py-1 rounded shadow-lg z-50 animate-in fade-in slide-in-from-bottom-2">
          {toastMsg}
        </div>
      )}

      <form onSubmit={handleSubmitStatus} className="flex items-center gap-2">
        <input type="hidden" name="tournament_id" value={tournamentId} />
        
        <div className="relative">
          <select
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 px-3 pr-8 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono font-bold uppercase text-white focus:outline-none focus:border-brand appearance-none cursor-pointer"
          >
            <option value="upcoming">Upcoming</option>
            <option value="registration">Registration Open</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
            ▼
          </div>
        </div>

        {status !== currentStatus && (
          <Button 
            type="submit" 
            size="sm" 
            disabled={isSubmitting}
            className="h-9 bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 animate-in fade-in"
          >
            {isSubmitting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Status
          </Button>
        )}
      </form>
    </div>
  );
}
