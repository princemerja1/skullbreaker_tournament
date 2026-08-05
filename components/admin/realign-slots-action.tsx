"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { realignTournamentSlots } from "@/app/actions/v2-admin";

interface RealignSlotsActionProps {
  tournamentId: string;
}

export function RealignSlotsAction({ tournamentId }: RealignSlotsActionProps) {
  const [isPending, startTransition] = useTransition();

  const handleRealign = () => {
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("tournamentId", tournamentId);
        await realignTournamentSlots(formData);
      } catch (err: any) {
        console.error("Failed to realign slots:", err);
        alert("Failed to realign slots: " + (err?.message || "Network/Server error. Check browser extensions or dev server."));
      }
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={handleRealign}
      className="border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 font-bold uppercase tracking-wider text-xs flex items-center gap-2"
    >
      {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {isPending ? "Re-aligning..." : "Re-align Slots"}
    </Button>
  );
}
