"use client";

import {
  Globe,
  IndianRupee,
  Tv,
  ShieldCheck,
  Zap,
  Users,
  Smartphone,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";

const STEPS = [
  {
    step: "01",
    title: "Claim your branded subdomain",
    desc: "Register your organization in 60 seconds. Choose your unique subdomain (yourname.skullbreaker.in) and upload your official team logos and brand colors.",
    badge: "1 Minute Setup",
  },
  {
    step: "02",
    title: "Set entry fees & UPI QR",
    desc: "Configure entry amounts and add your personal UPI ID / QR code. Player registration fees go straight to your bank account with zero middleman deductions.",
    badge: "Direct UPI",
  },
  {
    step: "03",
    title: "Publish brackets & stream live",
    desc: "Share your tournament link on WhatsApp and Discord. Review payments with 1-click verification, allocate slots, and plug animated graphics into OBS Studio.",
    badge: "Match Day Ready",
  },
];

const FEATURES = [
  {
    icon: Globe,
    title: "Branded Subdomain & Custom Identity",
    desc: "Your players see your logo, brand colors, and official rules on your custom subdomain (e.g. yourname.skullbreaker.in).",
    tag: "Branding",
    color: "text-brand",
    bgColor: "bg-brand/10",
    borderColor: "border-brand/20",
  },
  {
    icon: IndianRupee,
    title: "Direct UPI Collections (0% Commission)",
    desc: "Zero platform cuts. When players register, entry fees land directly into your PhonePe, GPay, Paytm, or BHIM bank account.",
    tag: "Payments",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
  },
  {
    icon: Tv,
    title: "Live OBS Broadcast Overlays",
    desc: "Add a 1080p browser source into OBS Studio or Streamlabs to broadcast animated standings, MVP fraggers, and match schedules in real-time.",
    tag: "Streaming",
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/20",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat & Blacklist Screening",
    desc: "Automatically checks participating rosters against platform-wide hacker and toxic player registries to keep your community scrims fair.",
    tag: "Fair Play",
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/20",
  },
  {
    icon: Zap,
    title: "Instant Scoring & Leaderboard Engine",
    desc: "Input placement and kill counts after each round to generate official BGMI & Free Fire points tables with tie-breakers in seconds.",
    tag: "Automation",
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/20",
  },
  {
    icon: Smartphone,
    title: "Mobile-First Player UX",
    desc: "Engineered specifically for mobile gaming communities. Roster submission, UPI QR scan-and-pay, and slot cards are flawless on phones.",
    tag: "Mobile",
    color: "text-cyan-400",
    bgColor: "bg-cyan-500/10",
    borderColor: "border-cyan-500/20",
  },
  {
    icon: Users,
    title: "Staff & Co-Host Delegation",
    desc: "Invite casters, scorekeepers, and moderators with granular permissions (Owner, Admin, Moderator) without sharing master account passwords.",
    tag: "Operations",
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/20",
  },
];

export function OrgFeaturesGrid() {
  return (
    <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-7xl mx-auto font-sans space-y-16 sm:space-y-24">
      {/* 3-Step Process (Always 100% visible across 3 columns) */}
      <div className="space-y-8 sm:space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3">
          <span className="text-xs font-semibold text-brand uppercase tracking-wider">
            Quick Onboarding Workflow
          </span>
          <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            From setup to live tournament in three steps
          </h3>
          <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
            No technical knowledge required. Your complete white-label tournament portal is ready in minutes.
          </p>
        </div>

        {/* 3-Step Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {STEPS.map((s, idx) => (
            <div
              key={idx}
              className="p-5 sm:p-7 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/70 hover:border-zinc-700 transition-all flex flex-col justify-between relative overflow-hidden group shadow-lg"
            >
              {/* Subtle top indicator bar */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-brand/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-brand/10 border border-brand/30 flex items-center justify-center text-brand font-extrabold text-sm shadow-sm">
                    {s.step}
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 sm:py-1 rounded-full bg-zinc-900 text-zinc-300 border border-zinc-800">
                    {s.badge}
                  </span>
                </div>

                <div>
                  <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    {s.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed mt-1.5 sm:mt-2">
                    {s.desc}
                  </p>
                </div>
              </div>

              {idx < 2 && (
                <div className="hidden md:flex items-center justify-end pt-4 text-zinc-600">
                  <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Feature Cards Grid (Framer Motion Stagger) */}
      <div className="space-y-8 sm:space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3">
          <span className="text-xs font-semibold text-brand uppercase tracking-wider">
            Complete Feature Suite
          </span>
          <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
            Purpose-built for competitive esports operations
          </h3>
          <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
            Full support for battle royale point systems, disqualification screening, and professional streaming layouts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
                className="p-5 sm:p-7 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 transition-all flex flex-col justify-between group shadow-sm"
              >
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`h-11 w-11 sm:h-12 sm:w-12 rounded-2xl ${f.bgColor} ${f.borderColor} border flex items-center justify-center ${f.color}`}>
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-zinc-900 text-zinc-300 border border-zinc-800">
                      {f.tag}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-white mb-1.5 sm:mb-2 tracking-tight">
                      {f.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
