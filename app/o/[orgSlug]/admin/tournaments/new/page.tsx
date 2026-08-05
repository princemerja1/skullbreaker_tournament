"use client";

import { useState, use } from "react";
import { createOrgTournament } from "@/app/actions/org-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Trophy } from "lucide-react";
import Link from "next/link";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default function CreateOrgTournamentPage({ params }: Props) {
  const { orgSlug } = use(params);
  const [game, setGame] = useState("BGMI");
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <div className="p-6 md:p-10 w-full font-sans">
      <div className="mb-8">
        <Link href={`/o/${orgSlug}/admin/tournaments`} className="inline-flex items-center text-xs text-zinc-500 hover:text-white transition-colors mb-4 font-mono">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tournaments
        </Link>
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Trophy className="h-8 w-8 text-brand" /> Create Tournament
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Launch a new official tournament for <span className="font-bold text-white">{orgSlug}</span>.
        </p>
      </div>

      <form 
        onSubmit={() => setIsSubmitting(true)}
        action={createOrgTournament} 
        className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6"
      >
        <input type="hidden" name="org_slug" value={orgSlug} />

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Tournament Name *</label>
            <Input name="name" placeholder="e.g. Org BGMI Championship Season 1" required className="bg-zinc-950 border-zinc-800 text-white" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Game *</label>
              <select 
                name="game" 
                required 
                value={game} 
                onChange={(e) => setGame(e.target.value)} 
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand"
              >
                <option value="BGMI">BGMI</option>
                <option value="Valorant">Valorant</option>
                <option value="Free Fire">Free Fire</option>
                <option value="CODM">Call of Duty: Mobile</option>
                <option value="Pokemon Unite">Pokemon Unite</option>
                <option value="CS2">Counter-Strike 2</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Format *</label>
              <select name="format" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand">
                <option value="points">Points System (Battle Royale)</option>
                <option value="knockout">Knockout Bracket (5v5 / 1v1)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Duration Type *</label>
              <select name="is_multiple_days" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand">
                <option value="false">Single Day Tournament</option>
                <option value="true">Multiple Days Tournament</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">URL Slug *</label>
              <div className="flex items-center gap-1">
                <span className="text-zinc-500 font-mono text-xs whitespace-nowrap">{orgSlug}-</span>
                <Input name="slug" placeholder="championship-s1" required className="bg-zinc-950 border-zinc-800 text-white font-mono text-sm" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Description & Rules</label>
            <Textarea name="description" placeholder="Tournament rules, format breakdown, and match schedules..." rows={4} className="bg-zinc-950 border-zinc-800 text-white" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Entry Fee (₹) *</label>
              <Input type="number" name="entry_fee" placeholder="0 for Free" required defaultValue="0" className="bg-zinc-950 border-zinc-800 text-white font-mono" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Prize Pool</label>
              <Input type="text" name="prize_pool" placeholder="e.g. ₹50,000" className="bg-zinc-950 border-zinc-800 text-white" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Max Teams *</label>
              <Input type="number" name="max_teams" placeholder="100" defaultValue="100" required className="bg-zinc-950 border-zinc-800 text-white font-mono" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">Start Date</label>
            <Input type="datetime-local" name="start_date" className="bg-zinc-950 border-zinc-800 text-white font-mono" />
          </div>
          
          <TournamentBannerField initialGame={game} key={game} />

          <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-lg my-4">
            <span className="block text-xs font-bold uppercase text-white tracking-widest mb-1">Manual Payment Verification</span>
            <span className="block text-xs text-zinc-400 font-sans">
              All registrations for your organization tournaments will use your custom UPI QR code. Submitted payment screenshots will land directly in your <strong>Verify Payments</strong> queue for manual review.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">WhatsApp Group Link</label>
            <Input name="whatsapp_group_link" placeholder="https://chat.whatsapp.com/..." className="bg-zinc-950 border-zinc-800 text-white font-mono text-sm" />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">Players will be prompted to join this group after registering.</p>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end gap-3">
          <Link href={`/o/${orgSlug}/admin/tournaments`}>
            <Button type="button" variant="ghost" className="text-zinc-400 hover:text-white text-xs">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isSubmitting} className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs">
            <Save className="h-4 w-4 mr-2" /> {isSubmitting ? "Creating..." : "Create Tournament"}
          </Button>
        </div>
      </form>
    </div>
  );
}
