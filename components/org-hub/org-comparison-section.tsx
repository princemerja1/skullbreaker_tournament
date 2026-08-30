"use client";

import { XCircle, CheckCircle2, Flame, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OrgComparisonSection({ onOpenApplyModal }: { onOpenApplyModal: () => void }) {
  return (
    <section className="py-20 px-4 max-w-6xl mx-auto font-sans">
      <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-bold text-orange-400 uppercase tracking-widest font-mono">
          <Flame className="h-3.5 w-3.5" />
          <span>Real Talk for Tournament Hosts</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-tight">
          Stop Hosting Tournaments Like It's <span className="text-zinc-500 line-through">2018</span>
        </h2>
        <p className="text-zinc-400 text-sm sm:text-base font-sans leading-relaxed">
          If you've ever spent hours matching UPI transactions at 1 AM or arguing over point table calculations in Discord, you know the pain. Here's how SkullBreaker fixes it:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        {/* The Old Exhausting Way */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 border border-red-900/40 bg-gradient-to-b from-red-950/20 via-zinc-950 to-zinc-950 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-red-900/30 pb-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-red-400">
                The Old Chaotic Way
              </span>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/20">
                4+ Hours of Stress
              </span>
            </div>

            <h3 className="text-xl font-bold uppercase text-white tracking-wide">
              Spreadsheets, WhatsApp DMs & Late-Night Arguments
            </h3>

            <ul className="space-y-3.5 text-xs text-zinc-300 font-sans">
              <li className="flex items-start gap-3">
                <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Messy Google Forms:</strong> Players type incorrect IGNs, wrong character IDs, and leave out substitute names.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Chasing Fake UPI Screenshots:</strong> Manually checking bank apps while 40 captains spam your WhatsApp for slot numbers.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Manual Calculator Math:</strong> 45-minute delay after each match figuring out placement + kill points while players complain.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Zero Identity:</strong> Players think you are just a random Discord bot with no brand credibility.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Clunky Stream Graphics:</strong> Static Photoshop images that look outdated on YouTube live streams.
                </span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-red-950/30 border border-red-900/40 text-red-300 text-xs text-center font-mono">
            Result: Burnout, organizer fatigue, and delayed matches.
          </div>
        </div>

        {/* The SkullBreaker Way */}
        <div className="glass-card rounded-2xl p-6 sm:p-8 border-2 border-brand shadow-2xl shadow-brand/10 bg-gradient-to-b from-brand/10 via-zinc-950 to-zinc-950 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-brand/30 pb-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-brand">
                The SkullBreaker Way
              </span>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-brand text-white shadow-md shadow-brand/30">
                100% Automated
              </span>
            </div>

            <h3 className="text-xl font-bold uppercase text-white tracking-wide">
              Professional, White-Label Esports Operations
            </h3>

            <ul className="space-y-3.5 text-xs text-zinc-200 font-sans">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Your Own Branded Domain:</strong> Share <code className="text-brand font-mono">yourbrand.skullbreaker.in</code> with your custom logo, banners, and rules.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Direct 100% UPI to Your Bank:</strong> Players scan your UPI QR code directly. We take 0% cut from your entry fees.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Instant Standings & OCR:</strong> Automated BGMI & Free Fire scoring calculator. Generate official leaderboards in 10 seconds.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Broadcast-Ready OBS Overlays:</strong> Real-time animated stream overlays showing live standings, MVP fraggers, and match schedules.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Fair Play & Blacklist:</strong> Platform-wide anti-cheat registry prevents known banned players and toxic cheaters from registering.
                </span>
              </li>
            </ul>
          </div>

          <Button
            onClick={onOpenApplyModal}
            className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs h-11 shadow-lg shadow-brand/20 gap-2"
          >
            Upgrade Your Org Today <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
