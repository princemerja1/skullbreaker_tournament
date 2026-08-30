"use client";

import { useState } from "react";
import Link from "next/link";
import { OrgHeroSection } from "./org-hero-section";
import { OrgComparisonSection } from "./org-comparison-section";
import { OrgInteractivePreview } from "./org-interactive-preview";
import { OrgPersonasSection } from "./org-personas-section";
import { OrgFeaturesGrid } from "./org-features-grid";
import { OrgPricingSection } from "./org-pricing-section";
import { OrgApplicationModal } from "./org-application-modal";
import { OrgFaqSection } from "./org-faq-section";
import { Button } from "@/components/ui/button";
import { Building2, Trophy, ArrowRight, Shield, Heart, Sparkles, Clock } from "lucide-react";

export function OrgHubClient() {
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("pro_pack");

  const handleOpenApplyModal = (planId = "pro_pack") => {
    setSelectedPlanId(planId);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-brand selection:text-white">
      {/* Top Fixed B2B Nav */}
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-black/85 backdrop-blur-md border-b border-zinc-900/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-extrabold text-base sm:text-lg uppercase tracking-widest text-white">
              SKULL<span className="text-brand">BREAKER</span>
            </span>
            <span className="bg-brand/10 border border-brand/30 text-brand text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded">
              FOR ORGS
            </span>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-xs uppercase tracking-wider font-bold text-zinc-400">
          <a href="#interactive-preview" className="hover:text-white transition-colors">
            Live Demo
          </a>
          <a href="#who-is-this-for" className="hover:text-white transition-colors">
            Who It's For
          </a>
          <a href="#features" className="hover:text-white transition-colors">
            Features
          </a>
          <a href="#prepaid-pricing" className="hover:text-white transition-colors">
            Prepaid Passes
          </a>
          <a href="#faqs" className="hover:text-white transition-colors">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/org/status">
            <Button
              size="sm"
              variant="outline"
              className="border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:text-white text-xs font-mono uppercase tracking-wider hidden sm:inline-flex gap-1.5"
            >
              <Clock className="h-3 w-3 text-brand" /> Track Status
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => handleOpenApplyModal("pro_pack")}
            className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-brand/20"
          >
            Launch Portal
          </Button>
        </div>
      </header>

      {/* Main Sections */}
      <main>
        {/* 1. Hero Section */}
        <OrgHeroSection onOpenApplyModal={() => handleOpenApplyModal("pro_pack")} />

        {/* 2. Old Way vs. SkullBreaker Way Comparison */}
        <OrgComparisonSection onOpenApplyModal={() => handleOpenApplyModal("pro_pack")} />

        {/* 3. Interactive Live Portal Preview */}
        <div id="interactive-preview">
          <OrgInteractivePreview />
        </div>

        {/* 4. Target Personas (Colleges, Clans, Cafes, Casters) */}
        <div id="who-is-this-for">
          <OrgPersonasSection />
        </div>

        {/* 5. Features & 3-Step Process */}
        <div id="features">
          <OrgFeaturesGrid />
        </div>

        {/* 6. Transparent Prepaid Pricing */}
        <div id="prepaid-pricing">
          <OrgPricingSection onSelectPlan={(planId) => handleOpenApplyModal(planId)} />
        </div>

        {/* 7. Creator Note / Authenticity */}
        <section className="py-16 px-4 max-w-4xl mx-auto">
          <div className="glass-card rounded-2xl p-8 md:p-10 border border-zinc-800 bg-zinc-950/80 space-y-4 text-center md:text-left flex flex-col md:flex-row items-center gap-8">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-brand via-orange-500 to-yellow-500 flex items-center justify-center text-white shrink-0 shadow-xl shadow-brand/20">
              <Heart className="h-10 w-10 fill-white/20" />
            </div>
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-brand font-bold">
                A Note From The SkullBreaker Team
              </span>
              <h3 className="text-xl font-bold uppercase text-white tracking-wide">
                Why We Built SkullBreaker for Organizations
              </h3>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                "We spent years running competitive scrims on WhatsApp, copy-pasting room IDs in Discord, and manually summing up kill scores on Excel at 1 AM. We know the stress tournament hosts endure. We created this white-label platform so you can focus on building your brand and community — while our software automates the rest."
              </p>
            </div>
          </div>
        </section>

        {/* 8. FAQ Section */}
        <div id="faqs">
          <OrgFaqSection />
        </div>

        {/* 9. Bottom High-Conversion CTA Banner */}
        <section className="py-20 px-4 max-w-5xl mx-auto text-center">
          <div className="glass-card rounded-3xl p-10 md:p-16 border border-brand/40 bg-gradient-to-b from-brand/15 via-zinc-950 to-black space-y-6 shadow-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3.5 py-1 text-xs font-bold text-brand uppercase tracking-widest font-mono">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Instant Setup • 0% Commission</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase text-white tracking-tight leading-tight">
              Ready to Upgrade Your <br />
              <span className="text-brand">Tournament Brand?</span>
            </h2>
            <p className="text-zinc-400 text-sm max-w-xl mx-auto font-sans leading-relaxed">
              Launch your custom subdomain today. Direct 100% UPI to your bank, live OBS broadcast graphics, and automated points tables.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Button
                size="lg"
                onClick={() => handleOpenApplyModal("pro_pack")}
                className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-sm px-10 h-12 shadow-xl shadow-brand/30 gap-2"
              >
                Claim Your Subdomain Now <ArrowRight className="h-4 w-4" />
              </Button>
              <Link href="/org/status">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto border-zinc-800 text-zinc-300 hover:text-white text-xs font-mono uppercase tracking-wider h-12"
                >
                  Track Existing Application
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-10 px-6 text-center text-xs text-zinc-500 font-mono space-y-2">
        <p>© 2026 SkullBreaker Esports Platform. White-Label Esports Tournament Infrastructure for India.</p>
        <p className="text-[11px] text-zinc-600">BGMI, Free Fire MAX & Valorant are trademarks of their respective owners.</p>
      </footer>

      {/* Self-Service Application Modal */}
      <OrgApplicationModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        initialPlanId={selectedPlanId}
      />
    </div>
  );
}
