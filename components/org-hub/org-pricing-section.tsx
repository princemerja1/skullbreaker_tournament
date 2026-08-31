"use client";

import { useState } from "react";
import { Check, ArrowRight, RotateCcw, IndianRupee, Clock, Zap, Shield, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OrgPricingSectionProps {
  onSelectPlan: (planId: string) => void;
}

const CREDIT_TIERS = [
  {
    id: "1_credit",
    credits: 1,
    name: "1 Tournament Credit",
    price: 200,
    perEvent: "₹200 / event",
    subtitle: "Single Tournament Pass",
    badge: null,
    discountBadge: null,
    isPopular: false,
  },
  {
    id: "3_credits",
    credits: 3,
    name: "3 Tournament Credits",
    price: 600,
    perEvent: "₹200 / event",
    subtitle: "Weekend Cup Series",
    badge: null,
    discountBadge: null,
    isPopular: false,
  },
  {
    id: "5_credits",
    credits: 5,
    name: "5 Tournament Credits",
    price: 750,
    perEvent: "₹150 / event",
    subtitle: "Monthly Scrims Pack",
    badge: "Most Popular",
    discountBadge: "Save 25%",
    isPopular: true,
  },
  {
    id: "10_credits",
    credits: 10,
    name: "10 Tournament Credits",
    price: 1500,
    perEvent: "₹150 / event",
    subtitle: "Full League Season",
    badge: "Best Value",
    discountBadge: "Save 25%",
    isPopular: false,
  },
];

const INCLUDED_FEATURES = [
  "Branded Subdomain (yourname.skullbreaker.in)",
  "100% Direct UPI Collections (0% Platform Fee)",
  "Live Animated OBS Broadcast Overlays",
  "Automated BGMI & Free Fire Points Engine",
  "Platform Anti-Cheat & Blacklist Screening",
  "Staff & Co-Host Role Delegation",
  "Lifetime Credit Validity (Never Expires)",
  "Instant Refund on Cancelled Events",
];

export function OrgPricingSection({ onSelectPlan }: OrgPricingSectionProps) {
  const [selectedCredits, setSelectedCredits] = useState(5);

  const selectedTier = CREDIT_TIERS.find((t) => t.credits === selectedCredits) || CREDIT_TIERS[2];

  return (
    <section id="prepaid-pricing" className="py-16 sm:py-24 px-3 sm:px-4 max-w-6xl mx-auto font-sans space-y-10 sm:space-y-14">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Transparent Pricing
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
          Simple, pay-as-you-host credits
        </h2>
        <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          From ₹150 to ₹200 per tournament. Zero monthly subscriptions and 100% of player entry fees go straight to your bank.
        </p>
      </div>

      {/* Main Pricing Hero Card */}
      <div className="rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-950 via-zinc-950 to-black p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        {/* Glow Accent */}
        <div className="absolute top-0 right-1/4 w-72 h-72 bg-brand/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Interactive Credit Presets */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider font-mono">
                Choose Credit Volume
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white">
                Select tournament hosting passes
              </h3>
            </div>

            {/* Credit Selector Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CREDIT_TIERS.map((tier) => {
                const isSelected = selectedCredits === tier.credits;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedCredits(tier.credits)}
                    className={`p-3 sm:p-3.5 rounded-2xl text-left border transition-all relative flex flex-col justify-between ${
                      isSelected
                        ? "border-brand bg-brand/10 shadow-lg shadow-brand/10 ring-1 ring-brand"
                        : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                  >
                    {tier.discountBadge && (
                      <span className="absolute -top-2.5 right-2 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold bg-emerald-500 text-white shadow-sm">
                        {tier.discountBadge}
                      </span>
                    )}
                    <div>
                      <div className="text-base sm:text-lg font-extrabold text-white">
                        {tier.credits} {tier.credits === 1 ? "Credit" : "Credits"}
                      </div>
                      <div className="text-[11px] text-zinc-400 font-medium">
                        {tier.perEvent}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-brand mt-2">
                      ₹{tier.price}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Included Feature List */}
            <div className="pt-4 border-t border-zinc-800/80 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block font-mono">
                Everything Included in Every Credit:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-300">
                {INCLUDED_FEATURES.map((feat, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Checkout Preview Box */}
          <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl border-2 border-brand/40 bg-zinc-900/70 space-y-6 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 font-mono">
                  Hosting Pass Summary
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Instant Activation
                </span>
              </div>

              <div>
                <h4 className="text-xl sm:text-2xl font-black text-white">
                  {selectedTier.name}
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {selectedTier.subtitle} • {selectedTier.perEvent}
                </p>
              </div>

              <div className="pt-3 border-t border-zinc-800">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-black text-white">
                    ₹{selectedTier.price}
                  </span>
                  <span className="text-xs text-zinc-500 font-mono">one-time ({selectedTier.perEvent})</span>
                </div>
                <p className="text-xs text-emerald-400 font-medium mt-1">
                  0% platform commission on player registrations
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                onClick={() => onSelectPlan(selectedTier.id)}
                className="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm h-12 rounded-xl shadow-lg shadow-brand/25 gap-2 transition-all"
              >
                Get {selectedTier.credits} {selectedTier.credits === 1 ? "Credit" : "Credits"} (₹{selectedTier.price}) <ArrowRight className="h-4 w-4" />
              </Button>
              <p className="text-[11px] text-zinc-500 text-center font-mono">
                Credits never expire • Instant refund on cancellation
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Credit Policy Reassurance Box */}
      <div className="p-4 sm:p-7 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 text-xs sm:text-sm text-zinc-300 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0 border border-emerald-500/20">
            <RotateCcw className="h-4 w-4" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-semibold text-white text-xs sm:text-sm">Instant Credit Refund</h4>
            <p className="text-zinc-400 leading-relaxed text-xs">
              If an event is cancelled before match day, 1 credit is immediately refunded back to your organization wallet.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-2 sm:p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0 border border-amber-500/20">
            <Clock className="h-4 w-4" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-semibold text-white text-xs sm:text-sm">Credits Never Expire</h4>
            <p className="text-zinc-400 leading-relaxed text-xs">
              Your purchased credits stay in your account forever. Host tournaments whenever your schedule allows.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="p-2 sm:p-2.5 rounded-xl bg-blue-500/10 text-blue-400 shrink-0 border border-blue-500/20">
            <IndianRupee className="h-4 w-4" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-semibold text-white text-xs sm:text-sm">0% Commission on Entry Fees</h4>
            <p className="text-zinc-400 leading-relaxed text-xs">
              Players pay your UPI directly. 100% of registrations go straight into your bank without middleman cuts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
