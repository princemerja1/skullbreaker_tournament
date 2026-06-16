import { createSponsor } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function NewSponsorPage() {
  return (
    <div className="p-6 md:p-10 max-w-2xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cms" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to CMS
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Add Partner / Sponsor</h1>
        <p className="text-zinc-400 font-sans mt-2">Showcase a new sponsor on the organization's pages.</p>
      </div>

      <form action={createSponsor} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Partner Name</label>
              <Input name="name" placeholder="e.g. Red Bull" required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Partnership Tier</label>
              <select name="tier" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="title">Title Sponsor</option>
                <option value="partner" selected>Partner</option>
                <option value="affiliate">Affiliate</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Logo URL</label>
            <Input name="logo_url" placeholder="https://example.com/logo.png" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Website URL</label>
            <Input name="website_url" placeholder="https://..." />
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Save className="h-4 w-4 mr-2" /> Add Partner
          </Button>
        </div>
      </form>
    </div>
  );
}
