"use client";

import { useState } from "react";
import { Calculator, IndianRupee, TrendingUp, Sparkles, CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export function OrgRoiCalculator() {
  const [entryFee, setEntryFee] = useState(100);
  const [teamCount, setTeamCount] = useState(48);
  const [tournamentsPerMonth, setTournamentsPerMonth] = useState(4);

  // Pro pack estimated cost per tournament = ₹440
  const costPerTournament = 440;
  const grossRevenuePerTournament = entryFee * teamCount;
  const monthlyGrossRevenue = grossRevenuePerTournament * tournamentsPerMonth;
  const monthlyPlatformCost = costPerTournament * tournamentsPerMonth;
  const netEarnings = monthlyGrossRevenue - monthlyPlatformCost;

  return (
    <section className="py-16 px-4 max-w-5xl mx-auto font-sans">
      <div className="glass-card p-8 md:p-12 rounded-2xl border border-zinc-800 bg-zinc-950/60 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-zinc-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-brand text-xs font-bold uppercase tracking-widest font-mono mb-1">
              <Calculator className="h-4 w-4" /> Organizer ROI Calculator
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold uppercase text-white tracking-wide">
              Calculate Your Revenue & Margins
            </h3>
          </div>
          <div className="text-xs text-zinc-400 font-mono">
            Based on the <span className="text-brand font-bold">Pro Series Pack</span> (₹440 / tournament)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Sliders Area */}
          <div className="lg:col-span-7 space-y-6">
            {/* Entry Fee Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400 uppercase font-bold">Team Entry Fee</span>
                <span className="text-white font-bold text-sm">₹{entryFee} / squad</span>
              </div>
              <input
                type="range"
                min="0"
                max="1000"
                step="25"
                value={entryFee}
                onChange={(e) => setEntryFee(parseInt(e.target.value) || 0)}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-[10px] text-zinc-600 font-mono">
                <span>Free (₹0)</span>
                <span>₹500</span>
                <span>₹1,000</span>
              </div>
            </div>

            {/* Teams Count Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400 uppercase font-bold">Teams Per Tournament</span>
                <span className="text-white font-bold text-sm">{teamCount} Squads</span>
              </div>
              <input
                type="range"
                min="12"
                max="128"
                step="4"
                value={teamCount}
                onChange={(e) => setTeamCount(parseInt(e.target.value) || 12)}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-[10px] text-zinc-600 font-mono">
                <span>12 Teams</span>
                <span>64 Teams</span>
                <span>128 Teams</span>
              </div>
            </div>

            {/* Monthly Tournaments Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-400 uppercase font-bold">Tournaments Hosted Per Month</span>
                <span className="text-white font-bold text-sm">{tournamentsPerMonth} Events</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="1"
                value={tournamentsPerMonth}
                onChange={(e) => setTournamentsPerMonth(parseInt(e.target.value) || 1)}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-[10px] text-zinc-600 font-mono">
                <span>1 Event</span>
                <span>10 Events</span>
                <span>20 Events</span>
              </div>
            </div>
          </div>

          {/* Revenue Breakdown Result Card */}
          <div className="lg:col-span-5 bg-zinc-900/90 border border-zinc-800 rounded-xl p-6 text-center space-y-4">
            <div>
              <p className="text-xs uppercase font-bold tracking-widest text-zinc-500 font-mono">
                Monthly Net Revenue
              </p>
              <h4 className="text-3xl sm:text-4xl font-extrabold text-emerald-400 font-mono mt-1">
                {formatCurrency(netEarnings)}
              </h4>
              <p className="text-[11px] text-zinc-400 font-sans mt-0.5">
                After deducting platform infrastructure costs
              </p>
            </div>

            <div className="divide-y divide-zinc-800/80 text-xs font-mono pt-2">
              <div className="py-2 flex justify-between text-zinc-400">
                <span>Gross Entry Volume:</span>
                <span className="text-white font-bold">{formatCurrency(monthlyGrossRevenue)}</span>
              </div>
              <div className="py-2 flex justify-between text-zinc-400">
                <span>Flat Platform Fee:</span>
                <span className="text-brand font-bold">-{formatCurrency(monthlyPlatformCost)}</span>
              </div>
              <div className="py-2 flex justify-between text-zinc-300">
                <span>Your Profit Margin:</span>
                <span className="text-emerald-400 font-bold">
                  {monthlyGrossRevenue > 0
                    ? `${Math.round((netEarnings / monthlyGrossRevenue) * 100)}%`
                    : "100%"}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Direct UPI: Funds land directly in your account
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
