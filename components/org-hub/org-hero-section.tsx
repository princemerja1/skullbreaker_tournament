"use client";

import { Sparkles, ArrowRight, CheckCircle2, Zap, Clock, ShieldCheck, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface OrgHeroSectionProps {
  onOpenApplyModal: () => void;
}

export function OrgHeroSection({ onOpenApplyModal }: OrgHeroSectionProps) {
  const scrollToPricing = () => {
    document.getElementById("prepaid-pricing")?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToPreview = () => {
    document.getElementById("interactive-preview")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative pt-28 pb-16 md:pt-36 md:pb-24 px-4 overflow-hidden">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-brand/15 rounded-full blur-[130px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-10 w-80 h-80 bg-orange-600/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto text-center space-y-7">
        {/* Community Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand uppercase tracking-widest animate-fade-in-up">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Built by Esports Organizers, for Esports Organizers</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold uppercase tracking-tight text-white leading-none">
          Run Pro Tournaments. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-yellow-400">
            Under Your Own Brand.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-zinc-300 text-sm sm:text-base md:text-lg max-w-2xl mx-auto font-sans leading-relaxed">
          Say goodbye to Google Forms, late-night WhatsApp screenshot matching, and manual calculator points math. Get a dedicated portal (<code className="text-brand font-mono">yourbrand.skullbreaker.in</code>) with automated registrations, direct UPI payments to your bank, live OBS stream overlays, and instant standings.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Button
            size="lg"
            onClick={onOpenApplyModal}
            className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-sm px-8 h-12 shadow-xl shadow-brand/25 gap-2"
          >
            Launch Your Org Portal <ArrowRight className="h-4 w-4" />
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={scrollToPreview}
            className="w-full sm:w-auto border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900 font-bold uppercase tracking-wider text-sm px-7 h-12"
          >
            See Live Demo
          </Button>

          <Button
            size="lg"
            variant="ghost"
            onClick={scrollToPricing}
            className="w-full sm:w-auto text-zinc-400 hover:text-white font-mono text-xs uppercase tracking-wider"
          >
            View Pricing →
          </Button>
        </div>

        {/* Status Tracker link */}
        <div>
          <Link
            href="/org/status"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-brand transition-colors font-mono uppercase tracking-wider"
          >
            <Clock className="h-3.5 w-3.5" /> Already applied? Track your portal status →
          </Link>
        </div>

        {/* Human Trust Points */}
        <div className="pt-6 border-t border-zinc-900/80 max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono text-zinc-300">
          <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>100% Direct UPI (0% Platform Fee)</span>
          </div>
          <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <Zap className="h-4 w-4 text-amber-400 shrink-0" />
            <span>10-Second Automated Points Tables</span>
          </div>
          <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" />
            <span>Integrated Cheater Blacklist</span>
          </div>
        </div>
      </div>
    </section>
  );
}
