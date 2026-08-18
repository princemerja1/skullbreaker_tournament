"use client";

import { Check, Sparkles, ArrowRight, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

interface OrgPricingSectionProps {
  onSelectPlan: (planId: string) => void;
}

const PREPAID_PLANS = [
  {
    id: "starter_pack",
    name: "Starter Pass",
    price: 999,
    perEvent: "₹500 / tournament",
    credits: 2,
    badge: "Community",
    isPopular: false,
    maxTeams: "64 Teams / Event",
    features: [
      "2 Official Tournament Credits",
      "Dedicated Subdomain (yourorg.skullbreaker.in)",
      "Direct UPI & QR Payment Collection",
      "Standard Rulebook & Policy Customization",
      "Player Verification & Blacklist Engine",
      "Credits Never Expire",
    ],
  },
  {
    id: "pro_pack",
    name: "Pro Series Pack",
    price: 2199,
    perEvent: "₹440 / tournament",
    credits: 5,
    badge: "Most Popular",
    isPopular: true,
    maxTeams: "128 Teams / Event",
    features: [
      "5 Official Tournament Credits",
      "All Starter Pass Features",
      "Broadcast-Ready OBS Live Overlays",
      "Live Stream Embeds & Dynamic Graphics",
      "Up to 128 Teams per Tournament",
      "Priority Verification Support",
      "Credits Never Expire",
    ],
  },
  {
    id: "elite_pack",
    name: "Elite League Pass",
    price: 3999,
    perEvent: "₹400 / tournament",
    credits: 10,
    badge: "Best Value",
    isPopular: false,
    maxTeams: "256 Teams / Event",
    features: [
      "10 Official Tournament Credits",
      "All Pro Series Features",
      "Custom Subdomain + Apex Domain Support",
      "Up to 256 Teams per Tournament",
      "Unlimited Moderator Accounts & Audit Log",
      "Dedicated Account Manager on WhatsApp",
      "Credits Never Expire",
    ],
  },
  {
    id: "custom_pack",
    name: "Custom Enterprise",
    price: null,
    perEvent: "Custom Volume Pricing",
    credits: "Custom",
    badge: "Enterprise",
    isPopular: false,
    maxTeams: "500+ Teams / Event",
    features: [
      "Custom Bulk Tournament Credits",
      "Full White-Label & Apex Custom Domain",
      "Tailored OBS Stream Overlays & Themes",
      "Dedicated High-Capacity Servers",
      "Multi-Game & Bracket Formats",
      "VIP 24/7 Phone & WhatsApp Ops Support",
    ],
  },
];

export function OrgPricingSection({ onSelectPlan }: OrgPricingSectionProps) {
  return (
    <section id="prepaid-pricing" className="py-16 px-4 max-w-7xl mx-auto font-sans">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-400 uppercase tracking-widest font-mono mb-3">
          <Zap className="h-3.5 w-3.5" />
          <span>Pay As You Go • Flexible Pricing</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          Transparent Prepaid Tournament Passes
        </h2>
        <p className="text-zinc-400 text-sm mt-2">
          Purchase tournament credits upfront or request a custom enterprise quote. Your purchased credits never expire.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {PREPAID_PLANS.map((plan) => {
          return (
            <div
              key={plan.id}
              className={`glass-card rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-300 ${
                plan.isPopular
                  ? "border-2 border-brand shadow-2xl shadow-brand/10 bg-zinc-950/80 lg:-translate-y-2"
                  : "border border-zinc-800 bg-zinc-950/50 hover:border-zinc-700"
              }`}
            >
              {plan.badge && (
                <div
                  className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest font-mono ${
                    plan.isPopular
                      ? "bg-brand text-white shadow-md shadow-brand/40"
                      : "bg-zinc-800 text-zinc-300 border border-zinc-700"
                  }`}
                >
                  {plan.badge}
                </div>
              )}

              <div>
                <div className="mb-4">
                  <h3 className="text-lg font-bold uppercase tracking-wider text-white">
                    {plan.name}
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-mono mt-0.5">{plan.maxTeams}</p>
                </div>

                <div className="mb-5 border-b border-zinc-800/80 pb-5">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-white font-mono">
                      {plan.price !== null ? formatCurrency(plan.price) : "Custom"}
                    </span>
                    {plan.price !== null && (
                      <span className="text-[10px] text-zinc-500 font-mono">one-time</span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand font-mono font-bold mt-1">
                    {plan.perEvent} {plan.price !== null ? `(${plan.credits} Tournaments)` : ""}
                  </p>
                </div>

                <ul className="space-y-2.5 mb-6 text-xs text-zinc-300 font-sans">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Button
                  onClick={() => onSelectPlan(plan.id)}
                  className={`w-full font-bold uppercase tracking-wider text-xs h-10 ${
                    plan.isPopular
                      ? "bg-brand hover:bg-brand-hover text-white shadow-lg shadow-brand/20"
                      : plan.id === "custom_pack"
                      ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white"
                      : "bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700"
                  }`}
                >
                  {plan.id === "custom_pack" ? "Request Custom Deal" : `Get ${plan.name}`}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
