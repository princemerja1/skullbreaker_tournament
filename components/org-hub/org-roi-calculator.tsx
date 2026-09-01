"use client";

import { useState } from "react";
import { Calculator, CheckCircle2 } from "lucide-react";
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
    <section className="py-20 px-4 max-w-5xl mx-auto font-sans">
      <div className="p-8 md:p-12 rounded-2xl border border-zinc-800 bg-zinc-950/60 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-zinc-800 pb-6">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-brand uppercase tracking-wider flex items-center gap-1.5">
              <Calculator className="h-4 w-4" /> Revenue Estimator
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Estimate your monthly tournament earnings
            </h3>
          </div>
          <div className="text-xs text-zinc-400">
            Based on <span className="text-brand font-semibold">Pro Series Pass</span> (₹440 / event)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Sliders Area */}
          <div className="lg:col-span-7 space-y-6">
            {/* Entry Fee Slider */}
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-zinc-400 font-medium">Team Entry Fee</span>
                <span className="text-white font-bold">₹{entryFee} / squad</span>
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
              <div className="flex justify-between text-[11px] text-zinc-500 font-medium">
                <span>Free (₹0)</span>
                <span>₹500</span>
                <span>₹1,000</span>
              </div>
            </div>

            {/* Teams Count Slider */}
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-zinc-400 font-medium">Participating Teams</span>
                <span className="text-white font-bold">{teamCount} Squads</span>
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
              <div className="flex justify-between text-[11px] text-zinc-500 font-medium">
                <span>12 Teams</span>
                <span>64 Teams</span>
                <span>128 Teams</span>
              </div>
            </div>

            {/* Monthly Tournaments Slider */}
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="text-zinc-400 font-medium">Events Hosted Per Month</span>
                <span className="text-white font-bold">{tournamentsPerMonth} Events</span>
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
              <div className="flex justify-between text-[11px] text-zinc-500 font-medium">
                <span>1 Event</span>
                <span>10 Events</span>
                <span>20 Events</span>
              </div>
            </div>
          </div>

          {/* Revenue Breakdown Result Card */}
          <div className="lg:col-span-5 bg-zinc-900/90 border border-zinc-800 rounded-2xl p-6 text-center space-y-4">
            <div>
              <p className="text-xs uppercase font-semibold tracking-wider text-zinc-400">
                Estimated Net Earnings
              </p>
              <h4 className="text-3xl sm:text-4xl font-extrabold text-emerald-400 mt-1">
                {formatCurrency(netEarnings)}
              </h4>
              <p className="text-xs text-zinc-500 mt-0.5">
                After platform hosting costs
              </p>
            </div>

            <div className="divide-y divide-zinc-800/80 text-xs pt-2">
              <div className="py-2.5 flex justify-between text-zinc-400">
                <span>Gross Entry Collections:</span>
                <span className="text-white font-semibold">{formatCurrency(monthlyGrossRevenue)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-zinc-400">
                <span>Flat Hosting Pass:</span>
                <span className="text-brand font-semibold">-{formatCurrency(monthlyPlatformCost)}</span>
              </div>
              <div className="py-2.5 flex justify-between text-zinc-300">
                <span>Retention Margin:</span>
                <span className="text-emerald-400 font-bold">
                  {monthlyGrossRevenue > 0
                    ? `${Math.round((netEarnings / monthlyGrossRevenue) * 100)}%`
                    : "100%"}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Direct UPI: 100% received in your bank
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
