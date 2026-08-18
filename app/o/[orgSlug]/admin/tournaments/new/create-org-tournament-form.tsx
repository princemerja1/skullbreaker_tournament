"use client";

import { useState } from "react";
import { createOrgTournament } from "@/app/actions/org-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Trophy, AlertTriangle, Sparkles, CreditCard } from "lucide-react";
import Link from "next/link";
import { TournamentBannerField } from "@/components/admin/tournament-banner-field";

interface CreateOrgTournamentFormProps {
  orgSlug: string;
  availableCredits: number;
}

export function CreateOrgTournamentForm({
  orgSlug,
  availableCredits,
}: CreateOrgTournamentFormProps) {
  const [game, setGame] = useState("BGMI");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasCredits = availableCredits > 0;

  return (
    <div className="space-y-6 font-sans">
      {/* Credit Status Banner */}
      {hasCredits ? (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs font-mono text-emerald-400">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>
              Available Credits: <strong>{availableCredits} Tournaments</strong> remaining. Creating this event will consume <strong>1 credit</strong>.
            </span>
          </div>
          <Link href={`/o/${orgSlug}/admin/billing`} className="underline font-bold text-white hover:text-emerald-300">
            Billing & Top-Up →
          </Link>
        </div>
      ) : (
        <div className="p-5 rounded-xl bg-red-950/40 border border-red-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-sans text-red-300">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white uppercase tracking-wider text-sm">
                0 Tournament Credits Remaining
              </h4>
              <p className="text-zinc-400 text-xs mt-0.5">
                Your organization has used all allocated tournament credits. Top up your wallet to launch this tournament.
              </p>
            </div>
          </div>
          <Link href={`/o/${orgSlug}/admin/billing`}>
            <Button size="sm" className="bg-brand text-white font-bold uppercase tracking-wider text-xs whitespace-nowrap">
              <CreditCard className="h-3.5 w-3.5 mr-1" /> Top Up Credits Now
            </Button>
          </Link>
        </div>
      )}

      <form
        onSubmit={() => setIsSubmitting(true)}
        action={createOrgTournament}
        className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6"
      >
        <input type="hidden" name="org_slug" value={orgSlug} />

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
              Tournament Name *
            </label>
            <Input
              name="name"
              placeholder="e.g. Org BGMI Championship Season 1"
              required
              disabled={!hasCredits}
              className="bg-zinc-950 border-zinc-800 text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Game *
              </label>
              <select
                name="game"
                required
                disabled={!hasCredits}
                value={game}
                onChange={(e) => setGame(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-brand disabled:opacity-50"
              >
                <option value="BGMI">BGMI</option>
                <option value="Valorant">Valorant</option>
                <option value="Free Fire">Free Fire</option>
                <option value="Call of Duty: Mobile">Call of Duty: Mobile</option>
                <option value="Pokemon UNITE">Pokemon UNITE</option>
                <option value="Clash Royale">Clash Royale</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Tournament Slug (URL Identifier) *
              </label>
              <Input
                name="slug"
                placeholder="championship-s1"
                required
                disabled={!hasCredits}
                className="bg-zinc-950 border-zinc-800 text-white font-mono text-sm"
              />
              <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                Will be accessible at /o/{orgSlug}/tournaments/{orgSlug}-[slug]
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
              Description & Rules
            </label>
            <Textarea
              name="description"
              disabled={!hasCredits}
              placeholder="Tournament rules, format breakdown, and match schedules..."
              rows={4}
              className="bg-zinc-950 border-zinc-800 text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Entry Fee (₹) *
              </label>
              <Input
                type="number"
                name="entry_fee"
                placeholder="0 for Free"
                required
                disabled={!hasCredits}
                defaultValue="0"
                className="bg-zinc-950 border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Prize Pool
              </label>
              <Input
                type="text"
                name="prize_pool"
                disabled={!hasCredits}
                placeholder="e.g. ₹50,000"
                className="bg-zinc-950 border-zinc-800 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Organising Cost (₹)
              </label>
              <Input
                type="number"
                name="cost_of_organising"
                disabled={!hasCredits}
                placeholder="e.g. 5000"
                defaultValue="0"
                className="bg-zinc-950 border-zinc-800 text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
                Max Teams *
              </label>
              <Input
                type="number"
                name="max_teams"
                placeholder="100"
                defaultValue="100"
                required
                disabled={!hasCredits}
                className="bg-zinc-950 border-zinc-800 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
              Start Date
            </label>
            <Input
              type="datetime-local"
              name="start_date"
              disabled={!hasCredits}
              className="bg-zinc-950 border-zinc-800 text-white font-mono"
            />
          </div>

          <TournamentBannerField initialGame={game} key={game} />

          <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-lg my-4">
            <span className="block text-xs font-bold uppercase text-white tracking-widest mb-1">
              Direct UPI Payment Collection
            </span>
            <span className="block text-xs text-zinc-400 font-sans">
              All registrations for your organization tournaments will use your custom UPI QR code. Submitted payment screenshots will land directly in your <strong>Verify Payments</strong> queue for manual review.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2">
              WhatsApp Group Link
            </label>
            <Input
              name="whatsapp_group_link"
              disabled={!hasCredits}
              placeholder="https://chat.whatsapp.com/..."
              className="bg-zinc-950 border-zinc-800 text-white font-mono text-sm"
            />
            <p className="text-[10px] text-zinc-500 mt-1 font-mono">
              Players will be prompted to join this group after registering.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end gap-3">
          <Link href={`/o/${orgSlug}/admin/tournaments`}>
            <Button type="button" variant="ghost" className="text-zinc-400 hover:text-white text-xs">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={isSubmitting || !hasCredits}
            className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs disabled:opacity-40"
          >
            <Save className="h-4 w-4 mr-2" />{" "}
            {isSubmitting ? "Creating..." : hasCredits ? "Create Tournament (-1 Credit)" : "Insufficient Credits"}
          </Button>
        </div>
      </form>
    </div>
  );
}
