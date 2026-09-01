"use client";

import { useTransition } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateOrgMatchTime, deleteOrgMatch } from "@/app/actions/org-admin";

interface UpdateMatchFormProps {
  matchId: string;
  tournamentId: string;
  isMultipleDays: boolean;
  defaultMatchDay: number;
  defaultScheduledTime: string;
}

export function OrgUpdateMatchTimeForm({
  matchId,
  tournamentId,
  isMultipleDays,
  defaultMatchDay,
  defaultScheduledTime,
}: UpdateMatchFormProps) {
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await updateOrgMatchTime(formData);
      } catch (err: any) {
        console.error("Failed to update match time:", err);
        alert("Failed to update match time: " + (err?.message || "Network/Server error."));
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 max-w-sm">
      <input type="hidden" name="match_id" value={matchId} />
      <input type="hidden" name="tournament_id" value={tournamentId} />
      {isMultipleDays && (
        <Input
          type="number"
          name="match_day"
          defaultValue={defaultMatchDay}
          className="h-8 text-xs w-16 bg-zinc-950 border-zinc-800 focus:border-brand"
          required
          min="1"
        />
      )}
      <Input
        type="datetime-local"
        name="scheduled_time"
        defaultValue={defaultScheduledTime}
        className="h-8 text-xs w-auto bg-zinc-950 border-zinc-800 focus:border-brand"
      />
      <Button
        type="submit"
        size="sm"
        disabled={isPending}
        className="h-8 bg-zinc-800 hover:bg-zinc-700 text-white text-xs px-2 flex items-center gap-1"
      >
        {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Update"}
      </Button>
    </form>
  );
}

interface DeleteMatchActionProps {
  matchId: string;
  tournamentId: string;
}

export function OrgDeleteMatchAction({ matchId, tournamentId }: DeleteMatchActionProps) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm("Are you sure you want to delete this match?")) return;
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("match_id", matchId);
        formData.append("tournament_id", tournamentId);
        await deleteOrgMatch(formData);
      } catch (err: any) {
        console.error("Failed to delete match:", err);
        alert("Failed to delete match: " + (err?.message || "Network/Server error."));
      }
    });
  };

  return (
    <Button
      type="button"
      size="sm"
      variant="destructive"
      disabled={isPending}
      onClick={handleDelete}
      className="bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white border border-red-600/30"
      title="Delete Match"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
    </Button>
  );
}
