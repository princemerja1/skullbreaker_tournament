"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateOrgQuotasAndFeatures } from "@/app/actions/deals";
import { Sliders, Save, CheckCircle, Loader2, Calendar, Percent, CreditCard, Shield } from "lucide-react";
import type { OrganizationFeatures, BillingCycle } from "@/types/org";

interface OrgQuotasFormProps {
  orgId: string;
  features?: OrganizationFeatures;
  dealExpiresAt?: string | null;
  commissionRate?: number;
  billingCycle?: BillingCycle;
}

export function OrgQuotasForm({
  orgId,
  features,
  dealExpiresAt,
  commissionRate = 0,
  billingCycle = "free",
}: OrgQuotasFormProps) {
  const [isPending, startTransition] = useTransition();
  const [toastMsg, setToastMsg] = useState("");

  const [maxTournaments, setMaxTournaments] = useState(features?.max_tournaments ?? 10);
  const [maxTeams, setMaxTeams] = useState(features?.max_teams_per_tournament ?? 100);
  const [obsOverlays, setObsOverlays] = useState(features?.obs_overlays ?? false);
  const [customBranding, setCustomBranding] = useState(features?.custom_branding ?? true);
  const [liveStreaming, setLiveStreaming] = useState(features?.live_streaming ?? true);
  const [banSystem, setBanSystem] = useState(features?.ban_system ?? true);
  const [customDomain, setCustomDomain] = useState(features?.custom_domain ?? false);

  const [expiryDate, setExpiryDate] = useState(
    dealExpiresAt ? new Date(dealExpiresAt).toISOString().split("T")[0] : ""
  );
  const [commRate, setCommRate] = useState(commissionRate);
  const [billing, setBilling] = useState<BillingCycle>(billingCycle);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("org_id", orgId);
        formData.append("max_tournaments", String(maxTournaments));
        formData.append("max_teams_per_tournament", String(maxTeams));
        formData.append("obs_overlays", obsOverlays ? "true" : "false");
        formData.append("custom_branding", customBranding ? "true" : "false");
        formData.append("live_streaming", liveStreaming ? "true" : "false");
        formData.append("ban_system", banSystem ? "true" : "false");
        formData.append("custom_domain", customDomain ? "true" : "false");
        formData.append("deal_expires_at", expiryDate);
        formData.append("commission_rate", String(commRate));
        formData.append("billing_cycle", billing);

        await updateOrgQuotasAndFeatures(formData);
        setToastMsg("✅ Quotas & features updated successfully!");
        setTimeout(() => setToastMsg(""), 3000);
      } catch (err: any) {
        alert("Failed to update: " + (err?.message || "Error"));
      }
    });
  };

  return (
    <Card className="glass-card border-zinc-800">
      <CardHeader>
        <CardTitle className="text-white text-lg uppercase tracking-wider flex items-center gap-2">
          <Sliders className="h-5 w-5 text-brand" /> Quotas, Features & Contract Terms
        </CardTitle>
        <CardDescription className="text-zinc-400 text-xs">
          Configure maximum limits, feature gates, and commercial agreements for this organization.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {toastMsg && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono rounded-lg">
            {toastMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 font-sans">
          {/* Numerical Quota Limits */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
              Quota Limits
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800">
                <Label htmlFor="max_tournaments" className="text-xs text-zinc-400">
                  Max Tournaments Allowed
                </Label>
                <Input
                  id="max_tournaments"
                  type="number"
                  min="1"
                  max="1000"
                  value={maxTournaments}
                  onChange={(e) => setMaxTournaments(parseInt(e.target.value) || 1)}
                  className="bg-zinc-900 border-zinc-700 text-white font-mono text-sm"
                />
                <p className="text-[10px] text-zinc-500 font-mono">Total tournaments org can host</p>
              </div>

              <div className="space-y-1.5 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800">
                <Label htmlFor="max_teams" className="text-xs text-zinc-400">
                  Max Teams Per Tournament
                </Label>
                <Input
                  id="max_teams"
                  type="number"
                  min="2"
                  max="1000"
                  value={maxTeams}
                  onChange={(e) => setMaxTeams(parseInt(e.target.value) || 2)}
                  className="bg-zinc-900 border-zinc-700 text-white font-mono text-sm"
                />
                <p className="text-[10px] text-zinc-500 font-mono">Maximum participant team capacity</p>
              </div>
            </div>
          </div>

          {/* Feature Toggles */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
              Feature Entitlements
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  checked={obsOverlays}
                  onChange={(e) => setObsOverlays(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-brand"
                />
                <div>
                  <span className="text-xs font-bold text-white block">OBS Broadcast Overlays</span>
                  <span className="text-[10px] text-zinc-400 block">Stream graphics & live boards</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  checked={customBranding}
                  onChange={(e) => setCustomBranding(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-brand"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Custom Branding & Theme</span>
                  <span className="text-[10px] text-zinc-400 block">Custom colors, logos, banners</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  checked={liveStreaming}
                  onChange={(e) => setLiveStreaming(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-brand"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Live Stream Embeds</span>
                  <span className="text-[10px] text-zinc-400 block">YouTube stream embeds on portal</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                <input
                  type="checkbox"
                  checked={banSystem}
                  onChange={(e) => setBanSystem(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-brand"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Ban & Disqualification Engine</span>
                  <span className="text-[10px] text-zinc-400 block">Player blacklist & ban checks</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors sm:col-span-2">
                <input
                  type="checkbox"
                  checked={customDomain}
                  onChange={(e) => setCustomDomain(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-brand"
                />
                <div>
                  <span className="text-xs font-bold text-white block">Custom Subdomain / Apex Domain</span>
                  <span className="text-[10px] text-zinc-400 block">Enable dedicated domain routing (e.g. org.skullbreaker.in)</span>
                </div>
              </label>
            </div>
          </div>

          {/* Contract & Commercial Terms */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
              Commercial Agreement & Contract
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="billing_cycle" className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-zinc-500" /> Billing Model
                </Label>
                <select
                  id="billing_cycle"
                  value={billing}
                  onChange={(e) => setBilling(e.target.value as BillingCycle)}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-md p-2 text-xs font-mono focus:border-brand"
                >
                  <option value="free">Free / Partner Tier</option>
                  <option value="monthly">Monthly Subscription</option>
                  <option value="annual">Annual Subscription</option>
                  <option value="rev_share">Revenue Share %</option>
                  <option value="custom">Custom Deal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="commission_rate" className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Percent className="h-3.5 w-3.5 text-zinc-500" /> Platform Fee (%)
                </Label>
                <Input
                  id="commission_rate"
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={commRate}
                  onChange={(e) => setCommRate(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deal_expires_at" className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-zinc-500" /> Contract Expiry Date
                </Label>
                <Input
                  id="deal_expires_at"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-800 flex justify-end">
            <Button
              type="submit"
              disabled={isPending}
              className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider gap-2 px-6"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Quotas & Features
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
