"use client";

import { XCircle, CheckCircle2, ArrowRight, ShieldCheck, Zap, IndianRupee, Globe, Users, Trophy, Tv, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

const COMPARISON_ROWS = [
  {
    category: "Team Registrations & Rosters",
    icon: Users,
    manual: "Messy Google Forms with frequent typos in in-game IDs, missing substitute player details, and manual slot counting.",
    skullbreaker: "Structured squad registration with validated player IDs, captain contact details, and automated slot limit capping.",
  },
  {
    category: "Payment Verification & UPI",
    icon: IndianRupee,
    manual: "Sorting through dozens of payment screenshot slips in DMs and manually matching bank SMS alerts late at night.",
    skullbreaker: "Centralized 1-click verification queue. Payments land directly in your UPI; receipts and UTRs are queued for quick review.",
  },
  {
    category: "Room Credentials & Slot Allotment",
    icon: Lock,
    manual: "Copy-pasting slot lists manually in text channels where unverified teams hijack lobby slots or leak room credentials.",
    skullbreaker: "System assigns verified teams to dedicated slot numbers. Room IDs and passwords are organized securely for captains.",
  },
  {
    category: "Scoring & Points Calculation",
    icon: Zap,
    manual: "30 to 45 minutes of manual Excel math after every match. Frequent calculation disputes with participating teams.",
    skullbreaker: "Instant points calculator for BGMI and Free Fire. Enter kills and placements to publish official standings in seconds.",
  },
  {
    category: "Live Stream Broadcast Graphics",
    icon: Tv,
    manual: "Static Photoshop images that require manual editing and re-uploading between every round on stream.",
    skullbreaker: "Animated OBS Studio browser overlays. Stream live standings, match schedules, and MVP fragger popups in real time.",
  },
  {
    category: "Anti-Cheat & Player Integrity",
    icon: ShieldCheck,
    manual: "Known cheaters and toxic players easily rejoin scrims by changing their alias names or numbers.",
    skullbreaker: "Platform-wide anti-cheat registry checks rosters against banned player databases to keep your lobbies competitive.",
  },
  {
    category: "Brand Presence & Trust",
    icon: Globe,
    manual: "Anonymous tournament links with no dedicated home, no rulebook archives, and zero long-term brand equity.",
    skullbreaker: "Your own branded subdomain (yourname.skullbreaker.in) with custom logos, theme colors, and permanent match history.",
  },
  {
    category: "Staff Delegation & Permissions",
    icon: Trophy,
    manual: "Sharing master account passwords with casters, scorekeepers, and moderators, creating security risks.",
    skullbreaker: "Role-based staff invitations (Org Owner, Admin, Moderator) so team members can enter scores and manage lobbies safely.",
  },
];

export function OrgComparisonSection({ onOpenApplyModal }: { onOpenApplyModal: () => void }) {
  return (
    <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-6xl mx-auto font-sans space-y-8 sm:space-y-14">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Why Upgrade Your Workflow
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
          Manual Scrims vs. SkullBreaker Operations
        </h2>
        <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          See why tournament organizers, gaming clans, and college festivals upgrade from manual forms and spreadsheets to dedicated white-label infrastructure.
        </p>
      </div>

      {/* Comparison Grid Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 overflow-hidden shadow-2xl">
        {/* Table Column Headers (Desktop) */}
        <div className="hidden md:grid md:grid-cols-12 border-b border-zinc-800 bg-zinc-900/90 text-xs font-semibold uppercase tracking-wider">
          <div className="md:col-span-4 p-4 sm:p-5 text-zinc-400">
            Tournament Operation Area
          </div>
          <div className="md:col-span-4 p-4 sm:p-5 text-zinc-400 border-l border-zinc-800 flex items-center gap-2">
            <XCircle className="h-4 w-4 text-zinc-500 shrink-0" />
            <span>Traditional Manual Way</span>
          </div>
          <div className="md:col-span-4 p-4 sm:p-5 text-white bg-brand/10 border-l border-zinc-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>The SkullBreaker Way</span>
          </div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-zinc-800/60 text-xs sm:text-sm">
          {COMPARISON_ROWS.map((row, idx) => {
            const Icon = row.icon;
            return (
              <div
                key={idx}
                className="grid grid-cols-1 md:grid-cols-12 hover:bg-zinc-900/40 transition-colors p-4 sm:p-5 md:p-0 gap-3 md:gap-0"
              >
                {/* Category Header */}
                <div className="md:col-span-4 md:p-5 flex items-center md:items-start gap-3 bg-zinc-950/40">
                  <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">
                      {row.category}
                    </h4>
                  </div>
                </div>

                {/* Mobile Comparative Cards Container */}
                <div className="md:contents space-y-2 md:space-y-0">
                  {/* Manual Method */}
                  <div className="md:col-span-4 md:p-5 text-zinc-400 leading-relaxed md:border-l md:border-zinc-800/80 p-3 rounded-xl bg-zinc-900/30 md:bg-transparent border border-zinc-800/50 md:border-none">
                    <div className="flex items-start gap-2">
                      <span className="md:hidden text-[11px] font-bold text-zinc-500 uppercase shrink-0 mt-0.5">
                        Manual:
                      </span>
                      <span>{row.manual}</span>
                    </div>
                  </div>

                  {/* Skullbreaker Method */}
                  <div className="md:col-span-4 md:p-5 text-zinc-200 leading-relaxed bg-brand/5 md:border-l md:border-zinc-800/80 p-3 rounded-xl border border-brand/20 md:border-none">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="font-medium text-white">{row.skullbreaker}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer CTA inside comparison box */}
        <div className="p-4 sm:p-6 bg-zinc-900/70 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left space-y-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-white">
              Ready to upgrade your tournament operations?
            </h4>
            <p className="text-[11px] sm:text-xs text-zinc-400">
              Claim your organization subdomain and launch your first event in minutes.
            </p>
          </div>

          <Button
            onClick={onOpenApplyModal}
            className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-semibold text-xs px-6 h-10 rounded-xl shadow-md shadow-brand/20 gap-2 shrink-0"
          >
            Launch Your Portal <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
