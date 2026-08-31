"use client";

import { Check, Sparkles, Tag, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { PrepaidPlan } from "@/types/org";

interface PrepaidPlansGridProps {
  plans: PrepaidPlan[];
  onSelectPlan: (plan: PrepaidPlan) => void;
  supportPhone?: string;
}

export function PrepaidPlansGrid({ plans, onSelectPlan, supportPhone = "919724768500" }: PrepaidPlansGridProps) {
  const cleanPhone = (supportPhone || "919724768500").replace(/[^0-9]/g, "");

  return (
    <div className="space-y-4 font-sans">
      <div>
        <h3 className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
          <Zap className="h-5 w-5 text-brand" /> Available Prepaid Passes
        </h3>
        <p className="text-xs text-zinc-400">
          Purchase tournament credits upfront with instant platform UPI payment. Pay-as-you-host with lifetime credit validity (never expires).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const isPopular = plan.id === "5_credits" || plan.tournament_credits === 5 || plan.id === "pro_pack";
          const isBestValue = plan.id === "10_credits" || plan.tournament_credits === 10;
          const perEventPrice = Math.round(plan.price_inr / (plan.tournament_credits || 1));

          return (
            <div
              key={plan.id}
              className={`glass-card rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-200 ${
                isPopular
                  ? "border-2 border-brand shadow-xl shadow-brand/10 bg-zinc-950/90"
                  : isBestValue
                  ? "border border-amber-500/50 bg-zinc-950/80 shadow-lg shadow-amber-500/5"
                  : "border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              {plan.badge_text && (
                <div
                  className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest font-mono shadow-md ${
                    isPopular
                      ? "bg-brand text-white shadow-brand/30"
                      : isBestValue
                      ? "bg-amber-500 text-black shadow-amber-500/20"
                      : "bg-zinc-800 text-zinc-300 border border-zinc-700"
                  }`}
                >
                  {plan.badge_text}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">
                    Hosting Pass
                  </span>
                  <h3 className="text-lg font-bold uppercase tracking-wider text-white">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 font-sans">
                    {plan.tournament_credits === 1 && "Single tournament pass"}
                    {plan.tournament_credits === 3 && "Weekend tournament cup series"}
                    {plan.tournament_credits === 5 && "Monthly scrims & tournament pack"}
                    {plan.tournament_credits === 10 && "Full league & championship season"}
                    {plan.tournament_credits > 10 && "Custom high-volume hosting quota"}
                  </p>
                </div>

                <div className="pt-2 border-t border-zinc-800/80">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black text-white font-mono">
                      {formatCurrency(plan.price_inr)}
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">total</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xs font-mono font-bold text-brand">
                      {plan.tournament_credits} {plan.tournament_credits === 1 ? "Credit" : "Credits"}
                    </span>
                    <span className="text-zinc-600 text-xs">•</span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      ₹{perEventPrice} / event
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-zinc-300 font-sans pt-2 border-t border-zinc-800/80">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Branded Subdomain</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Direct UPI (0% Fee)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Live OBS Overlays</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Credits Never Expire</span>
                  </li>
                </ul>
              </div>

              <div className="pt-5">
                <Button
                  onClick={() => onSelectPlan(plan)}
                  className={`w-full font-bold uppercase tracking-wider text-xs h-9 rounded-xl shadow-md ${
                    isPopular
                      ? "bg-brand hover:bg-brand-hover text-white shadow-brand/20"
                      : isBestValue
                      ? "bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20"
                      : "bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700"
                  }`}
                >
                  Purchase Pass
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
