"use client";

import { useState } from "react";
import Link from "next/link";
import { OrgHeroSection } from "./org-hero-section";
import { OrgFeaturesGrid } from "./org-features-grid";
import { OrgPricingSection } from "./org-pricing-section";
import { OrgApplicationModal } from "./org-application-modal";
import { OrgFaqSection } from "./org-faq-section";
import { Button } from "@/components/ui/button";
import { Building2, Trophy, ArrowRight, Shield } from "lucide-react";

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
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-black/80 backdrop-blur-md border-b border-zinc-900/80 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-extrabold text-lg uppercase tracking-widest text-white">
              SKULL<span className="text-brand">BREAKER</span>
            </span>
            <span className="bg-brand/10 border border-brand/30 text-brand text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded">
              FOR ORGS
            </span>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs uppercase tracking-wider font-bold text-zinc-400">
          <a href="#prepaid-pricing" className="hover:text-white transition-colors">
            Prepaid Plans
          </a>
          <a href="#features" className="hover:text-white transition-colors">
            Features
          </a>
          <a href="#faqs" className="hover:text-white transition-colors">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            onClick={() => handleOpenApplyModal("pro_pack")}
            className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-brand/20"
          >
            Launch Org Portal
          </Button>
        </div>
      </header>

      {/* Main Sections */}
      <main>
        <OrgHeroSection onOpenApplyModal={() => handleOpenApplyModal("pro_pack")} />

        <div id="features">
          <OrgFeaturesGrid />
        </div>

        <div id="prepaid-pricing">
          <OrgPricingSection onSelectPlan={(planId) => handleOpenApplyModal(planId)} />
        </div>

        <div id="faqs">
          <OrgFaqSection />
        </div>

        {/* Bottom CTA Banner */}
        <section className="py-20 px-4 max-w-5xl mx-auto text-center">
          <div className="glass-card rounded-2xl p-10 md:p-14 border border-brand/40 bg-gradient-to-b from-brand/10 to-transparent space-y-6">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold uppercase text-white tracking-tight leading-tight">
              Ready to Upgrade Your <br />
              <span className="text-brand">Tournament Operations?</span>
            </h2>
            <p className="text-zinc-400 text-sm max-w-xl mx-auto font-sans">
              Join dozens of collegiate organizers, cafes, and pro esports organizations already hosting on SkullBreaker.
            </p>
            <Button
              size="lg"
              onClick={() => handleOpenApplyModal("pro_pack")}
              className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-sm px-10 h-12 shadow-xl shadow-brand/30"
            >
              Get Started with Your First Pass <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8 px-6 text-center text-xs text-zinc-600 font-mono">
        <p>© 2026 SkullBreaker Esports Platform. White-Label Esports Infrastructure.</p>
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
