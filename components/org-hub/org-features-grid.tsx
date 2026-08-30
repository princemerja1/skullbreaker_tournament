"use client";

import {
  Globe,
  IndianRupee,
  Tv,
  ShieldCheck,
  FileText,
  Users,
  Sparkles,
  Zap,
  ArrowRight,
  MessageSquare,
  CheckCircle,
} from "lucide-react";

const FEATURES = [
  {
    icon: Globe,
    title: "Your Subdomain & Custom Branding",
    desc: "Your players see your logo, your colors, and your rules at yourorg.skullbreaker.in. You own the tournament relationship.",
    tag: "Brand Identity",
  },
  {
    icon: IndianRupee,
    title: "100% Direct UPI into Your Bank",
    desc: "Zero platform cuts. When a player registers, entry fees go straight to your GPay, PhonePe, or Paytm QR. No waiting for payouts.",
    tag: "Direct Revenue",
  },
  {
    icon: Tv,
    title: "Live OBS Broadcast Overlays",
    desc: "Paste one link into OBS Studio. Instantly stream animated leaderboards, MVP fragger popups, and match schedules on YouTube.",
    tag: "Stream Ready",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat & Blacklist Registry",
    desc: "Automatically checks player IGNs and device IDs against known hacker registries to keep your scrims clean and competitive.",
    tag: "Competitive Integrity",
  },
  {
    icon: Zap,
    title: "10-Second Points Table Calculator",
    desc: "Enter placements and kills or use OCR score capture. Automated math calculates total points for BGMI & Free Fire in seconds.",
    tag: "Time Saver",
  },
  {
    icon: Users,
    title: "Staff & Moderator Roles",
    desc: "Invite your co-organizers, casters, and moderators with granular permissions so you don't have to share master passwords.",
    tag: "Teamwork",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Claim Your Subdomain",
    desc: "Pick your brand slug (e.g. soul-scrims.skullbreaker.in) and choose your prepaid tournament pass.",
  },
  {
    step: "02",
    title: "Plug in Your Logo & UPI",
    desc: "Add your organization logo, brand colors, and payment QR code in the self-service dashboard.",
  },
  {
    step: "03",
    title: "Launch & Share with Players",
    desc: "Create your tournament in 60 seconds. Share your sleek link across WhatsApp, Instagram, and Discord.",
  },
];

export function OrgFeaturesGrid() {
  return (
    <section className="py-20 px-4 max-w-7xl mx-auto font-sans space-y-20">
      {/* 3-Step Process */}
      <div>
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-bold text-brand uppercase tracking-widest font-mono">
            How It Works
          </span>
          <h3 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
            From Zero to Live Tournament in 3 Steps
          </h3>
          <p className="text-zinc-400 text-sm">
            No complex setup, no server coding, no waiting days for custom development.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((s, idx) => (
            <div
              key={idx}
              className="glass-card p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 relative overflow-hidden"
            >
              <span className="text-5xl font-extrabold font-mono text-zinc-800/60 absolute top-4 right-6 pointer-events-none">
                {s.step}
              </span>
              <div className="relative z-10 space-y-2">
                <span className="text-xs font-mono font-bold uppercase text-brand">
                  Step {s.step}
                </span>
                <h4 className="text-lg font-bold uppercase text-white tracking-wider">
                  {s.title}
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans pt-1">
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Feature Cards */}
      <div>
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-xs font-bold text-brand uppercase tracking-widest font-mono">
            Full Toolkit
          </h2>
          <h3 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
            Everything Built For Smooth Game Days
          </h3>
          <p className="text-zinc-400 text-sm">
            Engineered specifically for BGMI, Free Fire, and Valorant competitive formats in India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="glass-card p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 transition-all group relative overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-12 w-12 rounded-xl bg-brand/10 border border-brand/30 flex items-center justify-center text-brand group-hover:scale-110 transition-transform">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold bg-zinc-900 text-zinc-400 border border-zinc-800">
                      {f.tag}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-white uppercase tracking-wider mb-2">
                    {f.title}
                  </h4>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* WhatsApp Organizer Helpline */}
      <div className="p-6 md:p-8 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-zinc-950 to-zinc-950 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center md:text-left">
          <span className="text-[10px] uppercase font-mono px-2.5 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1.5">
            <MessageSquare className="h-3 w-3" /> Real Human Support
          </span>
          <h4 className="text-lg font-bold text-white uppercase tracking-wider">
            Want to talk to someone who runs tournaments?
          </h4>
          <p className="text-xs text-zinc-300 font-sans max-w-xl">
            Have questions about custom point systems, college festival sponsorships, or custom domains? Ping our team on WhatsApp directly.
          </p>
        </div>

        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20am%20exploring%20organization%20features%20and%20want%20to%20know%20more."
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-colors shrink-0 shadow-lg shadow-emerald-600/20 inline-flex items-center gap-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Chat on WhatsApp (+91 9724768500)</span>
        </a>
      </div>
    </section>
  );
}
