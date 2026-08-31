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
import { ArrowRight, Clock, Heart } from "lucide-react";

export function OrgHubClient() {
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("pro_pack");

  const handleOpenApplyModal = (planId = "pro_pack") => {
    setSelectedPlanId(planId);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#07080a] text-white font-sans selection:bg-brand selection:text-white relative overflow-hidden">
      {/* Background Ambience Layer: Subtle Dots & Atmospheric Gradient Glows */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        {/* Dot Matrix Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:32px_32px] opacity-80" />
        
        {/* Soft Ambient Radial Lights */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-gradient-to-b from-brand/12 via-brand/5 to-transparent rounded-full blur-[140px]" />
        <div className="absolute top-[35%] right-[-10%] w-[600px] h-[600px] bg-orange-600/5 rounded-full blur-[160px]" />
        <div className="absolute top-[65%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[160px]" />
      </div>

      {/* Top Navigation */}
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#07080a]/85 backdrop-blur-md border-b border-zinc-900/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-extrabold text-base sm:text-lg tracking-tight text-white uppercase">
              SKULL<span className="text-brand">BREAKER</span>
            </span>
            <span className="bg-zinc-900/90 border border-zinc-800 text-zinc-300 text-[11px] font-medium px-2 py-0.5 rounded-full">
              Organizations
            </span>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-zinc-400">
          <a href="#interactive-preview" className="hover:text-white transition-colors">
            Demo
          </a>
          <a href="#who-is-this-for" className="hover:text-white transition-colors">
            Who It's For
          </a>
          <a href="#features" className="hover:text-white transition-colors">
            Features
          </a>
          <a href="#prepaid-pricing" className="hover:text-white transition-colors">
            Pricing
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
              className="border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:text-white text-xs font-medium rounded-xl hidden sm:inline-flex gap-1.5 h-9"
            >
              <Clock className="h-3.5 w-3.5 text-zinc-400" /> Application Status
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => handleOpenApplyModal("pro_pack")}
            className="bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-xl px-4 h-9 shadow-md shadow-brand/20"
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
        <section className="py-20 px-4 max-w-4xl mx-auto">
          <div className="rounded-2xl p-8 md:p-10 border border-zinc-800 bg-zinc-950/80 flex flex-col md:flex-row items-center gap-8">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand via-orange-500 to-amber-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-brand/20">
              <Heart className="h-8 w-8 fill-white/20" />
            </div>
            <div className="space-y-2 text-center md:text-left">
              <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                Built by Tournament Hosts
              </span>
              <h3 className="text-xl font-bold text-white tracking-tight">
                Why we built SkullBreaker for Organizations
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 font-normal leading-relaxed">
                "We spent years running competitive scrims on WhatsApp, copy-pasting room credentials in Discord, and manually summing up kill scores on spreadsheets late at night. We know the stress tournament hosts endure. We created this white-label platform so you can focus on building your brand and community — while our software automates the rest."
              </p>
            </div>
          </div>
        </section>

        {/* 8. FAQ Section */}
        <div id="faqs">
          <OrgFaqSection />
        </div>

        {/* 9. Bottom High-Conversion CTA Banner */}
        <section className="py-24 px-4 max-w-5xl mx-auto text-center">
          <div className="rounded-3xl p-10 md:p-16 border border-brand/30 bg-gradient-to-b from-brand/10 via-zinc-950/90 to-[#07080a] space-y-6 shadow-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-4 py-1 text-xs text-zinc-300 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Instant Setup • 0% Platform Commission</span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">
              Ready to launch your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-amber-300">
                esports tournament portal?
              </span>
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              Get your custom subdomain, direct UPI payments to your bank, live OBS broadcast graphics, and automated points tables.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button
                size="lg"
                onClick={() => handleOpenApplyModal("pro_pack")}
                className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-semibold text-sm px-8 h-12 rounded-xl shadow-xl shadow-brand/30 gap-2"
              >
                Launch Your Portal <ArrowRight className="h-4 w-4" />
              </Button>
              <Link href="/org/status">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:text-white text-sm font-medium h-12 rounded-xl"
                >
                  Track Existing Application
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-10 px-6 text-center text-xs text-zinc-500 space-y-2">
        <p>© 2026 SkullBreaker Esports Platform. White-label tournament infrastructure.</p>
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
