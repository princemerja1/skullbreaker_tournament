"use client";

import { Check, Sparkles, Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import type { PrepaidPlan } from "@/types/org";

interface PrepaidPlansGridProps {
  plans: PrepaidPlan[];
  onSelectPlan: (plan: PrepaidPlan) => void;
}

export function PrepaidPlansGrid({ plans, onSelectPlan }: PrepaidPlansGridProps) {
  return (
    <div className="space-y-4 font-sans">
      <div>
        <h3 className="text-lg font-bold uppercase tracking-wider text-white">
          Available Prepaid Passes
        </h3>
        <p className="text-xs text-zinc-400">
          Purchase tournament credits upfront with instant platform UPI payment. Credits never expire.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const perTournament = plan.tournament_credits > 0 ? Math.round(plan.price_inr / plan.tournament_credits) : 0;
          const isPopular = plan.id === "pro_pack";
          const isCustom = plan.id === "custom_pack" || plan.price_inr === 0;

          return (
            <div
              key={plan.id}
              className={`glass-card rounded-xl p-6 flex flex-col justify-between relative transition-all ${
                isPopular
                  ? "border-2 border-brand shadow-xl shadow-brand/10 bg-zinc-950/80"
                  : isCustom
                  ? "border border-purple-500/40 bg-zinc-950/60 hover:border-purple-500/80"
                  : "border border-zinc-800 bg-zinc-950/50 hover:border-zinc-700"
              }`}
            >
              {plan.badge_text && (
                <div
                  className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest font-mono ${
                    isPopular
                      ? "bg-brand text-white"
                      : isCustom
                      ? "bg-purple-900/80 text-purple-300 border border-purple-700"
                      : "bg-zinc-800 text-zinc-300 border border-zinc-700"
                  }`}
                >
                  {plan.badge_text}
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="text-base font-bold uppercase tracking-wide text-white">
                      {plan.name}
                    </h4>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Up to {plan.max_teams_per_tournament} teams / event
                    </p>
                  </div>
                  <span className="bg-brand/10 text-brand px-2 py-0.5 rounded text-xs font-mono font-bold">
                    {plan.tournament_credits > 0 ? `+${plan.tournament_credits} Credits` : "Custom Credits"}
                  </span>
                </div>

                <div className="mb-4 border-b border-zinc-800/80 pb-4">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono">
                    {plan.price_inr > 0 ? formatCurrency(plan.price_inr) : "Custom"}
                  </span>
                  <p className="text-[11px] text-brand font-mono font-bold mt-0.5">
                    {plan.price_inr > 0 ? `₹${perTournament} / tournament` : "Tailored Enterprise Pricing"}
                  </p>
                </div>

                <ul className="space-y-2 mb-6 text-xs text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{plan.tournament_credits > 0 ? `${plan.tournament_credits} Tournament Credits` : "Custom Tournament Credit Allocation"}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>100% Direct UPI QR Payments</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{plan.features?.obs_overlays ? "Live OBS Broadcast Overlays" : "Standard Rules & Fair Play"}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>Credits Never Expire</span>
                  </li>
                </ul>
              </div>

              <div>
                {isCustom ? (
                  <a
                    href="https://wa.me/919724768500?text=Hi%20SuperAdmin,%20we%20need%20a%20Custom%20Tournament%20Credits%20quote%20for%20our%20organization."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center font-bold uppercase tracking-wider text-xs h-9 bg-purple-600 hover:bg-purple-500 text-white rounded-md"
                  >
                    Contact SuperAdmin on WhatsApp
                  </a>
                ) : (
                  <Button
                    onClick={() => onSelectPlan(plan)}
                    className={`w-full font-bold uppercase tracking-wider text-xs h-9 ${
                      isPopular
                        ? "bg-brand hover:bg-brand-hover text-white"
                        : "bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700"
                    }`}
                  >
                    Buy {plan.name}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
