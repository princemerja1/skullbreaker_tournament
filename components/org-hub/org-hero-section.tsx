"use client";

import { ArrowRight, ShieldCheck, Zap, IndianRupee, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    <section className="relative pt-24 pb-12 sm:pt-36 sm:pb-20 md:pt-40 md:pb-24 px-4 overflow-hidden">
      {/* Subtle Ambient Lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-gradient-to-tr from-brand/20 via-orange-500/10 to-transparent rounded-full blur-[150px] pointer-events-none -z-10" />

      <div className="max-w-4xl mx-auto text-center space-y-6 sm:space-y-8">
        {/* Value Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1.5 text-[11px] sm:text-xs text-zinc-300 font-medium backdrop-blur-sm shadow-sm">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Esports Infrastructure for Modern Organizers</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.15] sm:leading-[1.1]">
          Run professional tournaments under{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-amber-300">
            your own brand.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-zinc-300 text-sm sm:text-base md:text-lg max-w-2xl mx-auto font-normal leading-relaxed px-2">
          Skip manual spreadsheets and disorganized slot tracking. Get your own branded tournament portal with direct UPI collections, automated points tables, and live broadcast overlays — seamlessly shared with your WhatsApp and Discord communities.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-2">
          <Button
            size="lg"
            onClick={onOpenApplyModal}
            className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-semibold text-xs sm:text-sm px-7 h-11 sm:h-12 rounded-xl shadow-lg shadow-brand/25 gap-2 transition-all"
          >
            Launch Your Portal <ArrowRight className="h-4 w-4" />
          </Button>

          <Button
            size="lg"
            variant="outline"
            onClick={scrollToPreview}
            className="w-full sm:w-auto border-zinc-800 bg-zinc-900/50 text-zinc-200 hover:text-white hover:bg-zinc-800 font-medium text-xs sm:text-sm px-6 h-11 sm:h-12 rounded-xl transition-all"
          >
            Explore Platform Features
          </Button>

          <Button
            size="lg"
            variant="ghost"
            onClick={scrollToPricing}
            className="w-full sm:w-auto text-zinc-400 hover:text-white text-xs sm:text-sm px-4 h-10 sm:h-12 font-medium"
          >
            View Pricing
          </Button>
        </div>

        {/* 4 Trust Points (2x2 on mobile, 4 columns on desktop) */}
        <div className="pt-6 sm:pt-8 border-t border-zinc-900/80 max-w-4xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-xs sm:text-sm text-zinc-300">
          <div className="flex items-center justify-center gap-2 p-2.5 sm:p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-center">
            <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400 shrink-0" />
            <span className="font-medium text-[11px] sm:text-xs">Direct UPI (0% Fee)</span>
          </div>
          <div className="flex items-center justify-center gap-2 p-2.5 sm:p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-center">
            <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0" />
            <span className="font-medium text-[11px] sm:text-xs">Automated Points</span>
          </div>
          <div className="flex items-center justify-center gap-2 p-2.5 sm:p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-center">
            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-400 shrink-0" />
            <span className="font-medium text-[11px] sm:text-xs">Anti-Cheat Blacklist</span>
          </div>
          <div className="flex items-center justify-center gap-2 p-2.5 sm:p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 text-center">
            <Smartphone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-purple-400 shrink-0" />
            <span className="font-medium text-[11px] sm:text-xs">Mobile-First UX</span>
          </div>
        </div>
      </div>
    </section>
  );
}
