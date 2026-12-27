"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createOrgDeal } from "@/app/actions/deals";
import { Sparkles, Sliders, Check } from "lucide-react";

const PLAN_PRESETS = [
  {
    id: "standard",
    name: "Standard Partner",
    billingCycle: "free",
    maxTournaments: 5,
    maxTeams: 64,
    commissionRate: 0,
    obsOverlays: false,
    description: "Standard community tournaments with default features.",
  },
  {
    id: "pro",
    name: "Pro Esports Org",
    billingCycle: "rev_share",
    maxTournaments: 20,
    maxTeams: 128,
    commissionRate: 5,
    obsOverlays: true,
    description: "OBS streaming graphics, higher team capacity, and priority support.",
  },
  {
    id: "enterprise",
    name: "Enterprise League",
    billingCycle: "monthly",
    maxTournaments: 100,
    maxTeams: 512,
    commissionRate: 10,
    obsOverlays: true,
    description: "Unlimited scalability, custom branding, and dedicated broadcast tools.",
  },
];

export function NewDealForm() {
  const [selectedPlan, setSelectedPlan] = useState("standard");
  const [maxTournaments, setMaxTournaments] = useState(5);
  const [maxTeams, setMaxTeams] = useState(64);
  const [commissionRate, setCommissionRate] = useState(0);
  const [billingCycle, setBillingCycle] = useState("free");
  const [obsOverlays, setObsOverlays] = useState(false);

  const handlePlanSelect = (preset: (typeof PLAN_PRESETS)[0]) => {
    setSelectedPlan(preset.id);
    setMaxTournaments(preset.maxTournaments);
    setMaxTeams(preset.maxTeams);
    setCommissionRate(preset.commissionRate);
    setBillingCycle(preset.billingCycle);
    setObsOverlays(preset.obsOverlays);
  };

  return (
    <form action={createOrgDeal} className="space-y-6 font-sans">
      {/* Tier Preset Selector */}
      <div className="space-y-2">
        <Label className="text-xs text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-brand" /> Deal Tier Template Preset
        </Label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PLAN_PRESETS.map((p) => {
            const isSelected = selectedPlan === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePlanSelect(p)}
                className={`p-3 rounded-lg text-left transition-all border ${
                  isSelected
                    ? "bg-brand/10 border-brand text-white shadow"
                    : "bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs uppercase tracking-wider text-white">
                    {p.name}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 text-brand" />}
                </div>
                <p className="text-[11px] text-zinc-500 mt-1 leading-snug">{p.description}</p>
                <div className="mt-2 text-[10px] font-mono text-brand">
                  {p.maxTournaments} Tournaments • {p.maxTeams} Teams
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Basic Organization Info */}
      <div className="space-y-4 border-t border-zinc-800 pt-4">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-zinc-200 text-xs uppercase tracking-wider">
            Organization Name *
          </Label>
          <Input
            id="name"
            name="name"
            required
            placeholder="e.g. Thunderbolt Esports"
            className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 text-sm"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug" className="text-zinc-200 text-xs uppercase tracking-wider">
            Subdomain / Slug *
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="slug"
              name="slug"
              required
              placeholder="e.g. thunderbolt"
              className="bg-zinc-950 border-zinc-800 text-white font-mono placeholder-zinc-700 text-sm"
            />
            <span className="text-zinc-500 font-mono text-xs whitespace-nowrap">
              .charusat.ac.in
            </span>
          </div>
          <p className="text-[11px] text-zinc-500 font-mono">
            Only lowercase letters, numbers, and hyphens. URL will be thunderbolt.charusat.ac.in.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tagline" className="text-zinc-200 text-xs uppercase tracking-wider">
            Org Tagline (Optional)
          </Label>
          <Input
            id="tagline"
            name="tagline"
            placeholder="e.g. Premier Competitive Esports Organization"
            className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="contact_email" className="text-zinc-200 text-xs uppercase tracking-wider">
              Contact Email
            </Label>
            <Input
              id="contact_email"
              name="contact_email"
              type="email"
              placeholder="contact@thunderbolt.com"
              className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="contact_phone" className="text-zinc-200 text-xs uppercase tracking-wider">
              Contact Phone
            </Label>
            <Input
              id="contact_phone"
              name="contact_phone"
              placeholder="+91 98765 43210"
              className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="owner_email" className="text-zinc-200 text-xs uppercase tracking-wider">
            Org Admin User Email (Optional)
          </Label>
          <Input
            id="owner_email"
            name="owner_email"
            type="email"
            placeholder="user@example.com"
            className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 text-sm"
          />
          <p className="text-[11px] text-zinc-500">
            If user exists in CHARUSAT SPOURAL, they will immediately be granted Org Owner role.
          </p>
        </div>
      </div>

      {/* Quotas & Commercial Terms (Configurable) */}
      <div className="space-y-4 border-t border-zinc-800 pt-4">
        <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
          <Sliders className="h-3.5 w-3.5 text-brand" /> Quotas & Billing Terms
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="billing_cycle" className="text-xs text-zinc-400">
              Billing Model
            </Label>
            <select
              id="billing_cycle"
              name="billing_cycle"
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-md p-2 text-xs font-mono"
            >
              <option value="free">Free / Partner Tier</option>
              <option value="monthly">Monthly Subscription</option>
              <option value="annual">Annual Subscription</option>
              <option value="rev_share">Revenue Share %</option>
              <option value="custom">Custom Deal</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="max_tournaments" className="text-xs text-zinc-400">
              Max Tournaments
            </Label>
            <Input
              id="max_tournaments"
              name="max_tournaments"
              type="number"
              value={maxTournaments}
              onChange={(e) => setMaxTournaments(parseInt(e.target.value) || 1)}
              className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="max_teams_per_tournament" className="text-xs text-zinc-400">
              Max Teams Per Tournament
            </Label>
            <Input
              id="max_teams_per_tournament"
              name="max_teams_per_tournament"
              type="number"
              value={maxTeams}
              onChange={(e) => setMaxTeams(parseInt(e.target.value) || 1)}
              className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
            />
          </div>
        </div>

        <input type="hidden" name="commission_rate" value={commissionRate} />
        <input type="hidden" name="obs_overlays" value={obsOverlays ? "true" : "false"} />

        <div className="space-y-2">
          <Label htmlFor="deal_notes" className="text-zinc-200 text-xs uppercase tracking-wider">
            Internal Deal Notes (Optional)
          </Label>
          <textarea
            id="deal_notes"
            name="deal_notes"
            rows={2}
            placeholder="Contract notes, agreed terms, billing details..."
            className="w-full rounded-md bg-zinc-950 border border-zinc-800 text-white p-2.5 text-xs placeholder-zinc-700 font-sans"
          />
        </div>
      </div>

      <div className="pt-4 flex items-center justify-end gap-3 border-t border-zinc-800">
        <Link href="/admin/deals">
          <Button type="button" variant="ghost" className="text-zinc-400 hover:text-white text-xs">
            Cancel
          </Button>
        </Link>
        <Button
          type="submit"
          className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs"
        >
          Create Deal (Pending State)
        </Button>
      </div>
    </form>
  );
}
