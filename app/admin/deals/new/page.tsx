import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createOrgDeal } from "@/app/actions/deals";

export default function NewOrgDealPage() {
  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href="/admin/deals" className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-mono mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Deals
        </Link>
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Building2 className="h-8 w-8 text-brand" /> Create Organization Deal
        </h1>
        <p className="text-zinc-400 font-sans mt-1">
          Set up a new tenant organization deal. They will get their own branded portal and admin dashboard.
        </p>
      </div>

      <Card className="glass-card border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white uppercase tracking-wider">Deal Details</CardTitle>
          <CardDescription className="text-zinc-400 font-sans">
            Fill in the details for the new organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createOrgDeal} className="space-y-6 font-sans">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-200">Organization Name *</Label>
              <Input
                id="name"
                name="name"
                required
                placeholder="e.g. Thunderbolt Esports"
                className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug" className="text-zinc-200">Subdomain / Slug *</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="slug"
                  name="slug"
                  required
                  placeholder="e.g. thunderbolt"
                  className="bg-zinc-950 border-zinc-800 text-white font-mono placeholder-zinc-700"
                />
                <span className="text-zinc-500 font-mono text-sm whitespace-nowrap">.skullbreaker.in</span>
              </div>
              <p className="text-xs text-zinc-500 font-mono">
                Only lowercase letters, numbers, and hyphens. URL will be thunderbolt.skullbreaker.in (or /o/thunderbolt/).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tagline" className="text-zinc-200">Org Tagline (Optional)</Label>
              <Input
                id="tagline"
                name="tagline"
                placeholder="e.g. Premier Competitive Esports Organization"
                className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_email" className="text-zinc-200">Contact Email</Label>
                <Input
                  id="contact_email"
                  name="contact_email"
                  type="email"
                  placeholder="contact@thunderbolt.com"
                  className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_phone" className="text-zinc-200">Contact Phone</Label>
                <Input
                  id="contact_phone"
                  name="contact_phone"
                  placeholder="+91 98765 43210"
                  className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-800/80 pt-4">
              <Label htmlFor="owner_email" className="text-zinc-200">Org Admin User Email (Optional)</Label>
              <Input
                id="owner_email"
                name="owner_email"
                type="email"
                placeholder="user@example.com"
                className="bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700"
              />
              <p className="text-xs text-zinc-500">
                If specified and the user exists in SkullBreaker, they will immediately be granted Org Owner role. You can also add users later.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="deal_notes" className="text-zinc-200">Internal Deal Notes (Optional)</Label>
              <textarea
                id="deal_notes"
                name="deal_notes"
                rows={3}
                placeholder="Contract notes, agreed terms, billing details..."
                className="w-full rounded-md bg-zinc-950 border border-zinc-800 text-white p-3 text-sm placeholder-zinc-700 focus:outline-none focus:border-brand"
              />
            </div>

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-zinc-800">
              <Link href="/admin/deals">
                <Button type="button" variant="ghost" className="text-zinc-400 hover:text-white">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" className="bg-brand text-white hover:bg-brand/90 font-bold uppercase tracking-wider">
                Create Deal (Pending State)
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
