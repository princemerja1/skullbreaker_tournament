"use client";

import { useState } from "react";
import Link from "next/link";
import { OrgHeroSection } from "./org-hero-section";
import { OrgStatsStrip } from "./org-stats-strip";
import { OrgComparisonSection } from "./org-comparison-section";
import { OrgInteractivePreview } from "./org-interactive-preview";
import { OrgPersonasSection } from "./org-personas-section";
import { OrgFeaturesGrid } from "./org-features-grid";
import { OrgPricingSection } from "./org-pricing-section";
import { OrgApplicationModal } from "./org-application-modal";
import { OrgFaqSection } from "./org-faq-section";
import { Button } from "@/components/ui/button";
import { ArrowRight, Clock, Heart, Shield, MessageSquare, Menu, X } from "lucide-react";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <polygon points="10 15 15 12 10 9 10 15" fill="currentColor" />
    </svg>
  );
}

interface OrgHubClientProps {
  platformStats?: {
    orgsCount: number;
    tournamentsCount: number;
    teamsCount: number;
  };
  whatsappNumber?: string;
}

function SectionDivider() {
  return (
    <div className="max-w-6xl mx-auto px-4">
      <div className="h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
    </div>
  );
}

export function OrgHubClient({
  platformStats = { orgsCount: 0, tournamentsCount: 0, teamsCount: 0 },
  whatsappNumber = "919724768500",
}: OrgHubClientProps) {
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("5_credits");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleOpenApplyModal = (planId = "5_credits") => {
    setSelectedPlanId(planId);
    setIsApplyModalOpen(true);
    setIsMobileMenuOpen(false);
  };

  const handleScroll = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    const elem = document.getElementById(targetId);
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");

  return (
    <div className="min-h-screen bg-[#07080a] text-white font-sans selection:bg-brand selection:text-white relative overflow-hidden scroll-smooth">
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
      <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#07080a]/90 backdrop-blur-md border-b border-zinc-900/80 px-3 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-extrabold text-sm sm:text-lg tracking-tight text-white uppercase">
              SKULL<span className="text-brand">BREAKER</span>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] font-medium px-2 py-0.5 rounded-full">
              Orgs
            </span>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-zinc-400">
          <a
            href="#demo"
            onClick={(e) => handleScroll(e, "demo")}
            className="hover:text-white transition-colors"
          >
            Demo
          </a>
          <a
            href="#who-is-this-for"
            onClick={(e) => handleScroll(e, "who-is-this-for")}
            className="hover:text-white transition-colors"
          >
            Who It's For
          </a>
          <a
            href="#features"
            onClick={(e) => handleScroll(e, "features")}
            className="hover:text-white transition-colors"
          >
            Features
          </a>
          <a
            href="#pricing"
            onClick={(e) => handleScroll(e, "pricing")}
            className="hover:text-white transition-colors"
          >
            Pricing
          </a>
          <a
            href="#faqs"
            onClick={(e) => handleScroll(e, "faqs")}
            className="hover:text-white transition-colors"
          >
            FAQ
          </a>
        </nav>

        {/* Right CTA Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/org/status" className="hidden sm:inline-flex">
            <Button
              size="sm"
              variant="outline"
              className="border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:text-white text-xs font-medium rounded-xl gap-1.5 h-9"
            >
              <Clock className="h-3.5 w-3.5 text-zinc-400" /> Application Status
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={() => handleOpenApplyModal("5_credits")}
            className="bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-xl px-3.5 sm:px-4 h-9 shadow-md shadow-brand/20"
          >
            Launch Portal
          </Button>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5 text-brand" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="fixed top-16 left-0 right-0 z-30 bg-[#090a0f]/95 backdrop-blur-xl border-b border-zinc-800 p-5 space-y-4 lg:hidden animate-in slide-in-from-top-4 font-sans shadow-2xl">
          <nav className="flex flex-col space-y-3 text-sm font-semibold text-zinc-300">
            <a
              href="#demo"
              onClick={(e) => handleScroll(e, "demo")}
              className="p-2.5 rounded-xl hover:bg-zinc-900 hover:text-white transition-colors"
            >
              Interactive Demo
            </a>
            <a
              href="#who-is-this-for"
              onClick={(e) => handleScroll(e, "who-is-this-for")}
              className="p-2.5 rounded-xl hover:bg-zinc-900 hover:text-white transition-colors"
            >
              Who It's For (Colleges, Clans, Cafes)
            </a>
            <a
              href="#features"
              onClick={(e) => handleScroll(e, "features")}
              className="p-2.5 rounded-xl hover:bg-zinc-900 hover:text-white transition-colors"
            >
              Feature Suite & Workflow
            </a>
            <a
              href="#pricing"
              onClick={(e) => handleScroll(e, "pricing")}
              className="p-2.5 rounded-xl hover:bg-zinc-900 hover:text-white transition-colors text-brand font-bold"
            >
              Pricing (₹150 - ₹200 / Event)
            </a>
            <a
              href="#faqs"
              onClick={(e) => handleScroll(e, "faqs")}
              className="p-2.5 rounded-xl hover:bg-zinc-900 hover:text-white transition-colors"
            >
              Frequently Asked Questions
            </a>
          </nav>

          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <Link href="/org/status" className="block w-full">
              <Button
                variant="outline"
                className="w-full border-zinc-800 bg-zinc-900/80 text-zinc-300 text-xs font-semibold h-10 rounded-xl justify-center gap-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Clock className="h-4 w-4 text-zinc-400" /> Track Application Status
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Main Sections */}
      <main>
        {/* 1. Hero Section */}
        <OrgHeroSection onOpenApplyModal={() => handleOpenApplyModal("5_credits")} />

        {/* 2. Live Platform Stats Strip */}
        <OrgStatsStrip stats={platformStats} />

        <SectionDivider />

        {/* 3. Old Way vs. CHARUSAT SPOURAL Way Comparison (Features Target) */}
        <section id="features" className="scroll-mt-20 bg-zinc-950/30">
          <OrgComparisonSection onOpenApplyModal={() => handleOpenApplyModal("5_credits")} />
        </section>

        <SectionDivider />

        {/* 4. Interactive Live Portal Preview */}
        <section id="demo" className="scroll-mt-20">
          <OrgInteractivePreview />
        </section>

        <SectionDivider />

        {/* 5. Target Personas (Colleges, Clans, Cafes, Casters) */}
        <section id="who-is-this-for" className="scroll-mt-20 bg-zinc-950/30">
          <OrgPersonasSection />
        </section>

        <SectionDivider />

        {/* 6. 3-Step Process & Capabilities Suite */}
        <section id="workflow" className="scroll-mt-20">
          <OrgFeaturesGrid />
        </section>

        <SectionDivider />

        {/* 7. Transparent Prepaid Pricing */}
        <section id="pricing" className="scroll-mt-20 bg-zinc-950/30">
          <OrgPricingSection onSelectPlan={(planId) => handleOpenApplyModal(planId)} />
        </section>

        <SectionDivider />

        {/* 8. Creator Note / Authenticity */}
        <section className="py-12 sm:py-20 px-3 sm:px-4 max-w-4xl mx-auto">
          <div className="rounded-2xl p-5 sm:p-8 md:p-10 border border-zinc-800 bg-zinc-950/80 flex flex-col md:flex-row items-center md:items-start gap-5 sm:gap-8 shadow-xl">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-gradient-to-br from-brand via-orange-500 to-amber-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-brand/20">
              <Heart className="h-7 w-7 sm:h-8 sm:w-8 fill-white/20" />
            </div>
            <div className="space-y-2 text-center md:text-left">
              <span className="text-[11px] sm:text-xs font-semibold text-brand uppercase tracking-wider">
                Built by Tournament Hosts
              </span>
              <h3 className="text-lg sm:text-2xl font-bold text-white tracking-tight">
                Why we built CHARUSAT SPOURAL for Institutes & Clubs
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 font-normal leading-relaxed">
                "We spent years running competitive scrims on WhatsApp, copy-pasting room credentials in Discord, and manually summing up kill scores on spreadsheets late at night. We know the stress tournament hosts endure. We created this white-label platform so you can focus on building your brand and community — while our software automates the rest."
              </p>
            </div>
          </div>
        </section>

        <SectionDivider />

        {/* 9. FAQ Section */}
        <section id="faqs" className="scroll-mt-20">
          <OrgFaqSection whatsappNumber={whatsappNumber} />
        </section>

        {/* 10. Bottom High-Conversion CTA Banner */}
        <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-5xl mx-auto text-center">
          <div className="rounded-3xl p-6 sm:p-10 md:p-16 border border-brand/30 bg-gradient-to-b from-brand/10 via-zinc-950/90 to-[#07080a] space-y-4 sm:space-y-6 shadow-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3.5 py-1 text-[11px] sm:text-xs text-zinc-300 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Flat ₹150 - ₹200 / Event • 0% Platform Commission</span>
            </div>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">
              Ready to launch your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-400 to-amber-300">
                esports tournament portal?
              </span>
            </h2>
            <p className="text-zinc-400 text-xs sm:text-sm md:text-base max-w-xl mx-auto leading-relaxed px-2">
              Get your custom subdomain, direct UPI payments to your bank, live OBS broadcast graphics, and automated points tables.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 pt-2">
              <Button
                size="lg"
                onClick={() => handleOpenApplyModal("5_credits")}
                className="w-full sm:w-auto bg-brand hover:bg-brand-hover text-white font-semibold text-xs sm:text-sm px-8 h-11 sm:h-12 rounded-xl shadow-xl shadow-brand/30 gap-2"
              >
                Launch Your Portal <ArrowRight className="h-4 w-4" />
              </Button>
              <Link href="/org/status" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:text-white text-xs sm:text-sm font-medium h-11 sm:h-12 rounded-xl"
                >
                  Track Existing Application
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Comprehensive B2B SaaS Footer */}
      <footer className="border-t border-zinc-900 bg-black/40 py-12 sm:py-16 px-4 sm:px-12 text-zinc-400 font-sans text-xs">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-zinc-900/80">
          {/* Col 1: Brand & Overview */}
          <div className="space-y-3 sm:space-y-4 sm:col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white uppercase">
                SKULL<span className="text-brand">BREAKER</span>
              </span>
              <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] font-medium px-2 py-0.5 rounded-full">
                Orgs
              </span>
            </Link>
            <p className="text-xs text-zinc-400 leading-relaxed">
              White-label tournament infrastructure for esports organizations, gaming cafes, college festivals, and creators.
            </p>
            <div className="flex items-center gap-3 text-zinc-400 pt-1">
              <a
                href="https://www.instagram.com/thecharusat"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-zinc-900 hover:text-white hover:bg-zinc-800 transition-colors"
                aria-label="Instagram"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="https://www.youtube.com/@charusatuniversity"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-zinc-900 hover:text-white hover:bg-zinc-800 transition-colors"
                aria-label="YouTube"
              >
                <YoutubeIcon className="h-4 w-4" />
              </a>
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg bg-zinc-900 hover:text-white hover:bg-zinc-800 transition-colors"
                aria-label="WhatsApp"
              >
                <MessageSquare className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Col 2: Platform Navigation */}
          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-white">
              Platform
            </h5>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <a
                  href="#demo"
                  onClick={(e) => handleScroll(e, "demo")}
                  className="hover:text-white transition-colors"
                >
                  Interactive Demo
                </a>
              </li>
              <li>
                <a
                  href="#who-is-this-for"
                  onClick={(e) => handleScroll(e, "who-is-this-for")}
                  className="hover:text-white transition-colors"
                >
                  Target Organizers
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={(e) => handleScroll(e, "features")}
                  className="hover:text-white transition-colors"
                >
                  Feature Suite
                </a>
              </li>
              <li>
                <a
                  href="#pricing"
                  onClick={(e) => handleScroll(e, "pricing")}
                  className="hover:text-white transition-colors"
                >
                  Prepaid Hosting Passes
                </a>
              </li>
              <li>
                <Link href="/org/status" className="hover:text-white transition-colors">
                  Application Status Live
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Supported Games */}
          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-white">
              Supported Titles
            </h5>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>BGMI (Battlegrounds Mobile India)</li>
              <li>Free Fire MAX</li>
              <li>Valorant PC</li>
              <li>Call of Duty Mobile</li>
              <li>Custom Tournament Rulebooks</li>
            </ul>
          </div>

          {/* Col 4: Data Security & Infrastructure */}
          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-emerald-400" /> Data Security
            </h5>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Hosted on encrypted cloud infrastructure powered by Supabase. Each organization has fully isolated player databases with automated backups.
            </p>
            <p className="text-[11px] text-zinc-500 pt-1">
              Committed to responsible data handling under Indian IT Act guidelines.
            </p>
          </div>
        </div>

        {/* Bottom Credits & Trademarks */}
        <div className="max-w-6xl mx-auto pt-6 sm:pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left text-[11px] text-zinc-500">
          <p>© 2026 CHARUSAT SPOURAL Esports Platform. All rights reserved.</p>
          <p className="text-zinc-600">
            BGMI, Free Fire MAX & Valorant are trademarks of their respective owners.
          </p>
        </div>
      </footer>

      {/* Self-Service Application Modal */}
      <OrgApplicationModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        initialPlanId={selectedPlanId}
        whatsappNumber={whatsappNumber}
      />
    </div>
  );
}
