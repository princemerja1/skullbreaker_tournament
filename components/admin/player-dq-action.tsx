"use client";

import { useState, useTransition } from "react";
import { ShieldAlert, RotateCcw } from "lucide-react";
import { disqualifyPlayer, reinstatePlayer } from "@/app/actions/v2-admin";

interface PlayerDQActionProps {
  tournamentId: string;
  playerId: string;
  playerName: string;
  isDisqualified: boolean;
}

export function PlayerDQAction({
  tournamentId,
  playerId,
  playerName,
  isDisqualified,
}: PlayerDQActionProps) {
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    if (isDisqualified) {
      if (!confirm(`Are you sure you want to undisqualify / reinstate player "${playerName}"?`)) return;
      startTransition(async () => {
        try {
          const formData = new FormData();
          formData.append("tournamentId", tournamentId);
          formData.append("playerId", playerId);
          await reinstatePlayer(formData);
        } catch (err: any) {
          alert("Failed to reinstate player: " + err?.message);
        }
      });
    } else {
      const reason = prompt(`Reason for disqualifying player "${playerName}":`, "Individual Violation");
      if (reason === null) return;
      const escalate = confirm(`Do you also want to issue a Global Platform Ban for IGN "${playerName}"?`);

      startTransition(async () => {
        try {
          const formData = new FormData();
          formData.append("tournamentId", tournamentId);
          formData.append("playerId", playerId);
          formData.append("reason", reason || "Individual Violation");
          formData.append("escalateBan", escalate ? "true" : "false");
          await disqualifyPlayer(formData);
        } catch (err: any) {
          alert("Failed to disqualify player: " + err?.message);
        }
      });
    }
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded transition-colors ml-2 ${
        isDisqualified
          ? "bg-green-950/40 text-green-400 border border-green-800/40 hover:bg-green-900/60"
          : "bg-red-950/40 text-red-400 border border-red-900/40 hover:bg-red-900/60 opacity-0 group-hover:opacity-100"
      }`}
      title={isDisqualified ? "Click to Undisqualify Player" : "Click to Disqualify Player"}
    >
      {isDisqualified ? "Undisqualify" : "DQ"}
    </button>
  );
}
