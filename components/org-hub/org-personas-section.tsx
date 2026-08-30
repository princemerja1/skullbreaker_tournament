"use client";

import { GraduationCap, Users2, MonitorPlay, Gamepad2, Trophy, Radio } from "lucide-react";

const PERSONAS = [
  {
    icon: GraduationCap,
    title: "Colleges & Campus Fests",
    subtitle: "Inter-College & Annual Esports Tournaments",
    desc: "Run seamless BGMI or Valorant LAN cups for your college fest. No messy forms, instant student verification, and clear prize distribution tables.",
    tag: "College Fests",
  },
  {
    icon: Users2,
    title: "Esports Clans & Guilds",
    subtitle: "Weekly Paid Scrims & Clan Cups",
    desc: "Build clan loyalty and earn sustainable revenue by hosting official weekly scrims and tournaments under your clan's emblem.",
    tag: "Clans & Guilds",
  },
  {
    icon: MonitorPlay,
    title: "Gaming Cafes & LAN Centers",
    subtitle: "Weekend Showdowns & Cafe Leagues",
    desc: "Collect entry fees seamlessly, auto-generate round schedules for PC & mobile, and broadcast live standings on cafe TV displays.",
    tag: "Gaming Cafes",
  },
  {
    icon: Radio,
    title: "YouTubers, Casters & Streamers",
    subtitle: "Subscriber Cups & Live Casted Leagues",
    desc: "Elevate your live stream with animated OBS broadcast overlays, live MVP fragger popups, and automated slot allocations for viewers.",
    tag: "Content Creators",
  },
  {
    icon: Trophy,
    title: "Independent Tournament Organizers (TOs)",
    subtitle: "Professional Esports Business",
    desc: "Run 10x more tournaments with 1/10th the effort. Zero commission on entry fees means 100% of your earnings go straight to your bank.",
    tag: "Pro Organizers",
  },
  {
    icon: Gamepad2,
    title: "Esports Academies & Bootcamps",
    subtitle: "Scouting & Competitive Training",
    desc: "Track player kill statistics, analyze team placement consistency across multi-day matches, and scout rising talent objectively.",
    tag: "Talent Scouting",
  },
];

export function OrgPersonasSection() {
  return (
    <section className="py-16 px-4 max-w-7xl mx-auto font-sans">
      <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
        <h2 className="text-xs font-bold text-brand uppercase tracking-widest font-mono">
          Built For The Community
        </h2>
        <h3 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          Who Is SkullBreaker For?
        </h3>
        <p className="text-zinc-400 text-sm">
          Whether you are running your first college cup or managing weekly tier-1 scrims, our infrastructure scales with you.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PERSONAS.map((p, i) => {
          const Icon = p.icon;
          return (
            <div
              key={i}
              className="glass-card p-6 md:p-7 rounded-2xl border border-zinc-800 bg-zinc-950/60 hover:border-brand/40 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-xl bg-brand/10 border border-brand/20 text-brand group-hover:scale-110 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                    {p.tag}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold uppercase text-white tracking-wider">
                    {p.title}
                  </h4>
                  <p className="text-[11px] font-mono text-brand font-semibold mt-0.5">
                    {p.subtitle}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed mt-2.5 font-sans">
                    {p.desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
