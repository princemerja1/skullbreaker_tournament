"use client";

import { Check, ArrowRight, RotateCcw, IndianRupee, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

interface OrgPricingSectionProps {
  onSelectPlan: (planId: string) => void;
}

const PREPAID_PLANS = [
  {
    id: "starter_pack",
    name: "Starter",
    description: "Ideal for community organizers and colleges starting their first competitive cups.",
    price: 999,
    perEvent: "₹500 / event",
    credits: 2,
    badge: null,
    isPopular: false,
    features: [
      "2 Tournament Hosting Credits",
      "Branded Portal (yourname.skullbreaker.in)",
      "Direct UPI & QR Payment Verification",
      "Automated Points & Standings Engine",
      "Platform Anti-Cheat & Blacklist Screening",
      "Credits never expire",
    ],
  },
  {
    id: "pro_pack",
    name: "Pro Series",
    description: "Built for active gaming clans, weekly scrim organizers, and content creators.",
    price: 2199,
    perEvent: "₹440 / event",
    credits: 5,
    badge: "Most Popular",
    isPopular: true,
    features: [
      "5 Tournament Hosting Credits",
      "Everything in Starter, plus:",
      "Animated Live OBS Stream Overlays",
      "Live Stream Embeds & MVP Highlights",
      "Multi-Day & Multi-Match Support",
      "Priority Organizer Support",
      "Credits never expire",
    ],
  },
  {
    id: "elite_pack",
    name: "Elite League",
    description: "For major campus festivals, established esports leagues, and gaming cafes.",
    price: 3999,
    perEvent: "₹400 / event",
    credits: 10,
    badge: "Best Value",
    isPopular: false,
    features: [
      "10 Tournament Hosting Credits",
      "Everything in Pro Series, plus:",
      "Custom Domain Support",
      "Staff & Moderator Permission Roles",
      "Audit Logs & Operations History",
      "Dedicated Account Manager",
      "Credits never expire",
    ],
  },
  {
    id: "custom_pack",
    name: "Enterprise",
    description: "Custom volume and bespoke graphic themes for brand campaigns and national leagues.",
    price: null,
    perEvent: "Custom Volume Pricing",
    credits: "Custom",
    badge: null,
    isPopular: false,
    features: [
      "Bulk Tournament Credits",
      "Bespoke Stream Graphics & Theming",
      "Custom Registration & Data Fields",
      "Multi-Stage Group & Knockout Pipelines",
      "Commercial Invoices & Dedicated SLA",
      "Dedicated Technical Operations Lead",
    ],
  },
];

export function OrgPricingSection({ onSelectPlan }: OrgPricingSectionProps) {
  return (
    <section id="prepaid-pricing" className="py-24 px-4 max-w-7xl mx-auto font-sans space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Transparent Pricing
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Simple, pay-as-you-host plans
        </h2>
        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
          No mandatory monthly subscriptions and zero cuts from your player entry fees. Purchase prepaid credits and host whenever you're ready.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {PREPAID_PLANS.map((plan) => {
          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-300 ${
                plan.isPopular
                  ? "border-2 border-brand shadow-xl shadow-brand/10 bg-zinc-950/90 lg:-translate-y-2"
                  : "border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-wide bg-brand text-white shadow-md">
                  {plan.badge}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed min-h-[36px]">
                    {plan.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-zinc-800/80">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-extrabold text-white">
                      {plan.price !== null ? formatCurrency(plan.price) : "Custom"}
                    </span>
                    {plan.price !== null && (
                      <span className="text-xs text-zinc-500 font-medium">one-time</span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-brand mt-1">
                    {plan.perEvent} {plan.price !== null ? `(${plan.credits} Events)` : ""}
                  </p>
                </div>

                <ul className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-zinc-800/80">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="leading-tight">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <Button
                  onClick={() => onSelectPlan(plan.id)}
                  className={`w-full font-semibold text-xs h-11 rounded-xl transition-all ${
                    plan.isPopular
                      ? "bg-brand hover:bg-brand-hover text-white shadow-md shadow-brand/20"
                      : plan.id === "custom_pack"
                      ? "bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700"
                      : "bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800"
                  }`}
                >
                  {plan.id === "custom_pack" ? "Contact for Enterprise Quote" : `Get ${plan.name} Pass`}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Credit Policy Reassurance Box */}
      <div className="p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/40 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-zinc-300">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0 border border-emerald-500/20">
            <RotateCcw className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-white text-sm">Instant Credit Refund</h4>
            <p className="text-zinc-400 leading-relaxed">
              If an event is cancelled before match day, 1 credit is immediately refunded back to your organization wallet.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0 border border-amber-500/20">
            <Clock className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-white text-sm">Credits Never Expire</h4>
            <p className="text-zinc-400 leading-relaxed">
              Your purchased credits stay in your account forever. Host tournaments whenever your schedule allows.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 shrink-0 border border-blue-500/20">
            <IndianRupee className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-white text-sm">0% Commission on Entry Fees</h4>
            <p className="text-zinc-400 leading-relaxed">
              Players pay your UPI directly. 100% of registrations go straight into your bank without middleman cuts.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
