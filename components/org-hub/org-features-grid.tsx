"use client";

import {
  Globe,
  IndianRupee,
  Tv,
  ShieldCheck,
  Zap,
  Users,
  MessageSquare,
} from "lucide-react";

const FEATURES = [
  {
    icon: Globe,
    title: "Branded Subdomain & Custom Identity",
    desc: "Your players see your logo, colors, and official rules on your custom subdomain (e.g. yourname.skullbreaker.in).",
    tag: "Branding",
  },
  {
    icon: IndianRupee,
    title: "Direct UPI Collections",
    desc: "Zero platform fees. When players register, payments land straight in your GPay, PhonePe, or Paytm account.",
    tag: "Payments",
  },
  {
    icon: Tv,
    title: "Live OBS Broadcast Overlays",
    desc: "Simply add a browser source into OBS Studio to broadcast animated leaderboards, MVP popups, and match schedules.",
    tag: "Streaming",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat & Blacklist Registry",
    desc: "Screen team rosters against known hacker registries to keep your community lobbies clean and competitive.",
    tag: "Fair Play",
  },
  {
    icon: Zap,
    title: "Instant Scoring & Standings",
    desc: "Input placement and kill numbers or capture scores quickly to generate complete BGMI & Free Fire standings in seconds.",
    tag: "Automation",
  },
  {
    icon: Users,
    title: "Staff & Co-Host Permissions",
    desc: "Invite your casters, scorekeepers, and moderators with custom role permissions without sharing master passwords.",
    tag: "Operations",
  },
];

const STEPS = [
  {
    number: "1",
    title: "Create your organization",
    desc: "Choose your unique subdomain and configure your basic organization profile.",
  },
  {
    number: "2",
    title: "Add branding & UPI details",
    desc: "Upload your official logo, select brand colors, and add your payment UPI QR code.",
  },
  {
    number: "3",
    title: "Publish and host",
    desc: "Create your tournament in under two minutes and share registration links with your community.",
  },
];

export function OrgFeaturesGrid() {
  return (
    <section className="py-24 px-4 max-w-7xl mx-auto font-sans space-y-24">
      {/* 3-Step Process */}
      <div>
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <span className="text-xs font-semibold text-brand uppercase tracking-wider">
            Simple Workflow
          </span>
          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            From setup to live tournament in three steps
          </h3>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            No technical knowledge required. Your complete tournament portal is ready in minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((s, idx) => (
            <div
              key={idx}
              className="p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 relative overflow-hidden"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand font-bold text-sm">
                  {s.number}
                </div>
                <h4 className="text-lg font-bold text-white tracking-tight">
                  {s.title}
                </h4>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feature Cards */}
      <div>
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <span className="text-xs font-semibold text-brand uppercase tracking-wider">
            Everything You Need
          </span>
          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Purpose-built for competitive esports operations
          </h3>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            Full support for battle royale point systems, player verifications, and professional streaming layouts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-11 w-11 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full font-medium bg-zinc-900 text-zinc-400 border border-zinc-800">
                      {f.tag}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-white mb-1.5">
                      {f.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Organizer Support */}
      <div className="p-6 md:p-8 rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-950/20 via-zinc-950 to-zinc-950 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1.5">
            <MessageSquare className="h-3 w-3" /> Direct Organizer Support
          </span>
          <h4 className="text-lg font-bold text-white pt-1">
            Need advice on format, custom scoring, or college festival setups?
          </h4>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
            Our team actively organizes esports events and is happy to help you structure your next tournament.
          </p>
        </div>

        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20am%20exploring%20organization%20features%20and%20want%20to%20know%20more."
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-all shrink-0 shadow-lg shadow-emerald-600/20 inline-flex items-center gap-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Chat on WhatsApp (+91 9724768500)</span>
        </a>
      </div>
    </section>
  );
}
