"use client";

import { useState, useTransition } from "react";
import { Building2, Save, FileText, CheckCircle2, ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateOrgBillingInfo } from "@/app/actions/org-billing";
import type { Organization } from "@/types/org";

interface OrgBillingProfileFormProps {
  orgSlug: string;
  org?: Organization;
}

export function OrgBillingProfileForm({ orgSlug, org }: OrgBillingProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [successMsg, setSuccessMsg] = useState("");

  const billingInfo = ((org?.features as any)?.billing_info) || {};

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    formData.append("org_slug", orgSlug);

    startTransition(async () => {
      try {
        await updateOrgBillingInfo(formData);
        setSuccessMsg("✅ Billing profile and GST details updated successfully!");
        setTimeout(() => setSuccessMsg(""), 4000);
      } catch (err: any) {
        alert("Failed to save billing profile: " + (err?.message || "Error"));
      }
    });
  };

  return (
    <Card className="glass-card border-zinc-800 font-sans shadow-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-brand" />
            <CardTitle className="text-white text-base uppercase tracking-wider">
              GST & Official Billing Profile
            </CardTitle>
          </div>
          <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
            Auto-applied to all Tax Invoices
          </span>
        </div>
        <CardDescription className="text-zinc-400 text-xs">
          Provide your official college, gaming cafe, or company registered details to generate compliant GST Tax Invoices for accounts and tax filings.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono rounded-xl flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="legal_name" className="text-zinc-300 text-xs font-semibold">
                Legal Entity / Organization Name
              </Label>
              <Input
                id="legal_name"
                name="legal_name"
                defaultValue={billingInfo.legal_name || org?.name || ""}
                placeholder="e.g. SRM Institute Esports Committee / GodLike Gaming Pvt Ltd"
                className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buyer_gstin" className="text-zinc-300 text-xs font-semibold">
                Client GSTIN Number (Optional)
              </Label>
              <Input
                id="buyer_gstin"
                name="buyer_gstin"
                defaultValue={billingInfo.buyer_gstin || ""}
                placeholder="e.g. 24AABCS1429B1Z8 (Leave blank if unregistered)"
                className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-mono uppercase"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="billing_address" className="text-zinc-300 text-xs font-semibold">
              Registered Billing Address
            </Label>
            <Input
              id="billing_address"
              name="billing_address"
              defaultValue={billingInfo.billing_address || ""}
              placeholder="e.g. Student Activity Centre, Academic Block 4, SG Highway, Ahmedabad - 380054"
              className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-sans"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="buyer_state" className="text-zinc-300 text-xs font-semibold">
                State / Place of Supply
              </Label>
              <Input
                id="buyer_state"
                name="buyer_state"
                defaultValue={billingInfo.buyer_state || "Gujarat"}
                placeholder="e.g. Gujarat, Maharashtra, Delhi"
                className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact_email" className="text-zinc-300 text-xs font-semibold">
                Accounts / Billing Email
              </Label>
              <Input
                id="contact_email"
                name="contact_email"
                type="email"
                defaultValue={org?.contact_email || ""}
                placeholder="accounts@yourorg.com"
                className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact_phone" className="text-zinc-300 text-xs font-semibold">
                Contact Phone / WhatsApp
              </Label>
              <Input
                id="contact_phone"
                name="contact_phone"
                defaultValue={org?.contact_phone || ""}
                placeholder="+91 98765 43210"
                className="bg-zinc-950 border-zinc-800 text-white text-xs h-9 rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={isPending}
              className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider h-9 px-5 rounded-xl shadow-md shadow-brand/20 gap-1.5"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Billing Profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
