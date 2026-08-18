"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateOrgTournamentPrizeDistribution } from "@/app/actions/org-admin";
import { Save, Plus, Trash2, IndianRupee } from "lucide-react";

export function OrgPrizeDistributionEditor({
  tournamentId,
  initialDistribution
}: {
  tournamentId: string;
  initialDistribution: any;
}) {
  const [distribution, setDistribution] = useState<Record<string, { amount: number; free_slot?: boolean }>>(() => {
    const initial = initialDistribution || {};
    const normalized: Record<string, { amount: number; free_slot?: boolean }> = {};
    for (const [rank, val] of Object.entries(initial)) {
      if (typeof val === "number" || typeof val === "string") {
        normalized[rank] = { amount: Number(val) || 0, free_slot: false };
      } else if (val && typeof val === "object") {
        normalized[rank] = {
          amount: Number((val as any).amount || 0),
          free_slot: !!(val as any).free_slot
        };
      }
    }
    return normalized;
  });
  const [newRank, setNewRank] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newFreeSlot, setNewFreeSlot] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const handleAdd = () => {
    if (!newRank || (!newFreeSlot && !newAmount)) return;
    setDistribution(prev => ({
      ...prev,
      [newRank]: {
        amount: newFreeSlot ? 0 : (parseInt(newAmount) || 0),
        free_slot: newFreeSlot
      }
    }));
    setNewRank("");
    setNewAmount("");
    setNewFreeSlot(false);
  };

  const handleRemove = (rank: string) => {
    setDistribution(prev => {
      const copy = { ...prev };
      delete copy[rank];
      return copy;
    });
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("tournament_id", tournamentId);
      formData.append("prize_distribution", JSON.stringify(distribution));
      await updateOrgTournamentPrizeDistribution(formData);
      setToastMsg("✅ Prize distribution saved!");
      setTimeout(() => setToastMsg(""), 3000);
    } catch (err: any) {
      console.error(err);
      alert(err?.message || "Failed to save prize distribution.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
      {toastMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-mono rounded-lg">
          {toastMsg}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold uppercase tracking-widest text-white flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-brand" /> Prize Pool Distribution
          </h3>
          <p className="text-xs text-zinc-400 font-sans mt-0.5">
            Configure how prizes and free entries are awarded per placement rank.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={isSubmitting}
          className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider gap-2"
        >
          <Save className="h-4 w-4" /> Save Distribution
        </Button>
      </div>

      <div className="space-y-3">
        {Object.entries(distribution).length === 0 ? (
          <p className="text-xs text-zinc-500 font-mono italic">No prize ranks added yet.</p>
        ) : (
          Object.entries(distribution).map(([rank, item]) => (
            <div key={rank} className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="font-bold text-white uppercase">Rank #{rank}</span>
                {item.free_slot && (
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                    Free Entry Slot
                  </span>
                )}
                {item.amount > 0 && (
                  <span className="text-zinc-300">₹{item.amount}</span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => handleRemove(rank)}
                className="h-7 text-zinc-500 hover:text-red-400 hover:bg-zinc-900"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))
        )}
      </div>

      <div className="pt-4 border-t border-zinc-900 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Rank (e.g. 1st / Top 3)</label>
          <Input
            value={newRank}
            onChange={(e) => setNewRank(e.target.value)}
            placeholder="1st Place"
            className="bg-zinc-950 border-zinc-800 text-white text-xs"
          />
        </div>
        <div>
          <label className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1 block">Cash Prize (₹)</label>
          <Input
            type="number"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="1000"
            disabled={newFreeSlot}
            className="bg-zinc-950 border-zinc-800 text-white text-xs"
          />
        </div>
        <div className="flex items-center gap-2 h-9 px-2">
          <input
            type="checkbox"
            id="newFreeSlot"
            checked={newFreeSlot}
            onChange={(e) => setNewFreeSlot(e.target.checked)}
            className="rounded border-zinc-800 text-brand focus:ring-brand"
          />
          <label htmlFor="newFreeSlot" className="text-xs text-zinc-300 font-mono cursor-pointer">
            Free Entry Pass
          </label>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          variant="outline"
          className="border-zinc-800 bg-zinc-900 text-white text-xs font-mono uppercase tracking-wider gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" /> Add Rank
        </Button>
      </div>
    </div>
  );
}
