"use client";

import { Sparkles, Trophy, Shield, ArrowRight, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OrgHeroSectionProps {
  onOpenApplyModal: () => void;
}

export function OrgHeroSection({ onOpenApplyModal }: OrgHeroSectionProps) {
  const scrollToPricing = () => {
    document.getElementById("prepaid-pricing")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative pt-28 pb-16 md:pt-36 md:pb-24 px-4 overflow-hidden">
      {/* Glow Effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-brand/20 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-10 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto text-center space-y-6">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand uppercase tracking-widest animate-fade-in-up">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Esports Infrastructure for Modern Organizations</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold uppercase tracking-tight text-white leading-none">
          Host Tournaments Under <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-yellow-400">
            Your Own Brand
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-zinc-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto font-sans leading-relaxed">
          Launch your custom-branded tournament portal in seconds. Automated squad registrations, direct UPI payments to your bank, live OBS broadcast graphics, and anti-cheat protection.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Button
            size="lg"
            onClick={onOpenApplyModal}
            className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-sm px-8 h-12 shadow-xl shadow-brand/20 gap-2"
          >
            Launch Your Org Portal <ArrowRight className="h-4 w-4" />
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={scrollToPricing}
            className="w-full sm:w-auto border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900 font-bold uppercase tracking-wider text-sm px-8 h-12"
          >
            View Prepaid Plans
          </Button>
        </div>

        {/* Trust Points */}
        <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-zinc-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Pay-As-You-Go Credits
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> 100% Direct UPI Payouts
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Custom Subdomain Included
          </span>
        </div>
      </div>
    </section>
  );
}
