"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTournamentPrizeDistribution } from "@/app/actions/v2-admin";
import { Save, Plus, Trash2, IndianRupee } from "lucide-react";

export function PrizeDistributionEditor({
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
      const next = { ...prev };
      delete next[rank];
      return next;
    });
  };

  const handleChange = (rank: string, val: string) => {
    setDistribution(prev => ({
      ...prev,
      [rank]: {
        ...prev[rank],
        amount: parseInt(val) || 0
      }
    }));
  };

  const handleToggleFreeSlot = (rank: string, checked: boolean) => {
    setDistribution(prev => ({
      ...prev,
      [rank]: {
        ...prev[rank],
        amount: checked ? 0 : (prev[rank]?.amount || 0), // Enforce no cash prize when checked
        free_slot: checked
      }
    }));
  };

  return (
    <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
      <h3 className="text-xl font-bold uppercase text-white mb-2 flex items-center gap-2">
        <IndianRupee className="h-5 w-5 text-brand" /> Prize Distribution
      </h3>
      <p className="text-sm text-zinc-400 font-sans">Set the cash prize and benefits for each placement rank. This will be displayed on the public tournament page.</p>

      <div className="space-y-4">
        {Object.entries(distribution).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([rank, item]) => (
          <div key={rank} className="flex flex-col sm:flex-row sm:items-center gap-4 bg-zinc-900/50 p-4 rounded border border-zinc-800">
            <div className="flex-1">
              <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Rank</span>
              <p className="text-white font-bold text-lg">#{rank}</p>
            </div>
            <div className="flex-[2]">
              <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-1 block">Prize Amount (₹)</span>
              <Input
                type="number"
                value={item.free_slot ? "" : item.amount}
                disabled={item.free_slot}
                placeholder={item.free_slot ? "No Cash Prize" : "0"}
                onChange={(e) => handleChange(rank, e.target.value)}
                className="bg-zinc-950 border-zinc-700 h-10 font-bold text-white disabled:opacity-50 disabled:bg-zinc-900 disabled:text-zinc-500"
              />
            </div>
            <div className="flex-[2] flex items-center gap-2 mt-4 sm:mt-5">
              <input
                type="checkbox"
                id={`free-slot-${rank}`}
                checked={item.free_slot || false}
                onChange={(e) => handleToggleFreeSlot(rank, e.target.checked)}
                className="h-5 w-5 accent-brand rounded border-zinc-700 bg-zinc-950"
              />
              <label htmlFor={`free-slot-${rank}`} className="text-xs font-bold text-zinc-300 uppercase tracking-wider cursor-pointer">
                Free Slot in Upcoming Tournament
              </label>
            </div>
            <Button variant="ghost" size="icon" onClick={() => handleRemove(rank)} className="mt-4 sm:mt-5 text-red-500 hover:text-red-400 hover:bg-red-500/10 self-end sm:self-auto">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-4 bg-zinc-950 p-4 rounded border border-zinc-800 border-dashed">
        <div className="w-full sm:w-24">
          <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">Rank</label>
          <Input 
            type="number" 
            placeholder="e.g. 1" 
            value={newRank} 
            onChange={e => setNewRank(e.target.value)}
            className="bg-zinc-900 border-zinc-700 h-9"
          />
        </div>
        <div className="flex-1">
          <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 block">Amount (₹)</label>
          <Input 
            type="number" 
            placeholder={newFreeSlot ? "No Cash Prize" : "e.g. 5000"} 
            value={newFreeSlot ? "" : newAmount} 
            disabled={newFreeSlot}
            onChange={e => setNewAmount(e.target.value)}
            className="bg-zinc-900 border-zinc-700 h-9 disabled:opacity-50 disabled:bg-zinc-950"
          />
        </div>
        <div className="flex items-center gap-2 h-9 mb-1">
          <input
            type="checkbox"
            id="new-free-slot"
            checked={newFreeSlot}
            onChange={e => setNewFreeSlot(e.target.checked)}
            className="h-4 w-4 accent-brand rounded border-zinc-700 bg-zinc-900"
          />
          <label htmlFor="new-free-slot" className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest cursor-pointer select-none">
            Free Slot
          </label>
        </div>
        <Button onClick={handleAdd} className="bg-zinc-800 hover:bg-zinc-700 text-white h-9">
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>

      <form action={updateTournamentPrizeDistribution}>
        <input type="hidden" name="id" value={tournamentId} />
        <input type="hidden" name="prize_distribution" value={JSON.stringify(distribution)} />
        <Button type="submit" className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-12">
          <Save className="h-4 w-4 mr-2" /> Save Prize Distribution
        </Button>
      </form>
    </div>
  );
}
