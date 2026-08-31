"use client";

import { ArrowRight, ShieldCheck, Zap, IndianRupee } from "lucide-react";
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
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 px-4 overflow-hidden">
      {/* Subtle Ambient Lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-gradient-to-tr from-brand/20 via-orange-500/10 to-transparent rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-4xl mx-auto text-center space-y-8">
        {/* Value Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-1.5 text-xs text-zinc-300 font-medium backdrop-blur-sm shadow-sm">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Esports Infrastructure for Modern Organizers</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-[1.1]">
          Run professional tournaments under{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-amber-300">
            your own brand.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-zinc-300 text-base sm:text-lg md:text-xl max-w-2xl mx-auto font-normal leading-relaxed">
          Skip manual spreadsheets and chaotic WhatsApp groups. Get your own branded tournament portal with instant UPI collections, automated points tables, and live broadcast overlays.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            size="lg"
            onClick={onOpenApplyModal}
            className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-semibold text-sm px-8 h-12 rounded-xl shadow-lg shadow-brand/20 gap-2 transition-all"
          >
            Launch Your Portal <ArrowRight className="h-4 w-4" />
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={scrollToPreview}
            className="w-full sm:w-auto border-zinc-800 bg-zinc-900/50 text-zinc-200 hover:text-white hover:bg-zinc-800 font-medium text-sm px-6 h-12 rounded-xl transition-all"
          >
            Explore Platform Features
          </Button>

          <Button
            size="lg"
            variant="ghost"
            onClick={scrollToPricing}
            className="w-full sm:w-auto text-zinc-400 hover:text-white text-sm px-5 h-12 font-medium"
          >
            View Pricing
          </Button>
        </div>

        {/* Trust Points */}
        <div className="pt-8 border-t border-zinc-900/80 max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-300">
          <div className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <IndianRupee className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Direct UPI Payments (0% Fee)</span>
          </div>
          <div className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <Zap className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Instant Automated Standings</span>
          </div>
          <div className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" />
            <span>Anti-Cheat Blacklist Protection</span>
          </div>
        </div>
      </div>
    </section>
  );
}
