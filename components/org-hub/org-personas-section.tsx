"use client";

import { GraduationCap, Users2, MonitorPlay, Gamepad2, Trophy, Radio } from "lucide-react";

const PERSONAS = [
  {
    icon: GraduationCap,
    title: "Colleges & Campus Festivals",
    subtitle: "Inter-College & Annual Campus Cups",
    desc: "Host smooth campus tournaments without messy paper lists. Instant student roster verification, clear schedule brackets, and transparent prize distribution.",
  },
  {
    icon: Users2,
    title: "Esports Clans & Guilds",
    subtitle: "Weekly Paid Scrims & Community Cups",
    desc: "Build community loyalty and generate sustainable revenue by hosting weekly scrims and tournaments under your clan's emblem.",
  },
  {
    icon: MonitorPlay,
    title: "Gaming Cafes & LAN Arenas",
    subtitle: "Weekend Showdowns & Cafe Leagues",
    desc: "Collect entry fees with zero friction, automate slot allocation for PC and mobile titles, and display live standings on cafe screens.",
  },
  {
    icon: Radio,
    title: "Streamers & Casters",
    subtitle: "Subscriber Leagues & Creator Showmatches",
    desc: "Elevate your YouTube/Twitch broadcast with animated OBS stream graphics, MVP popups, and automated leaderboard transitions.",
  },
  {
    icon: Trophy,
    title: "Tournament Organizers",
    subtitle: "Scalable Esports Business Infrastructure",
    desc: "Host multiple concurrent tournaments with zero operational friction. Keep 100% of your player entry fees without platform cuts.",
  },
  {
    icon: Gamepad2,
    title: "Academies & Bootcamps",
    subtitle: "Scouting & Competitive Training",
    desc: "Track player kill statistics, analyze team consistency across multi-day matches, and scout rising talent with reliable data.",
  },
];

export function OrgPersonasSection() {
  return (
    <section className="py-20 px-4 max-w-7xl mx-auto font-sans">
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Built for the Gaming Community
        </span>
        <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Who uses SkullBreaker?
        </h3>
        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
          From student organizers hosting their first festival to established gaming clans running weekly competitive scrims.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PERSONAS.map((p, i) => {
          const Icon = p.icon;
          return (
            <div
              key={i}
              className="p-6 md:p-7 rounded-2xl border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 transition-all flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="h-11 w-11 rounded-xl bg-brand/10 border border-brand/20 text-brand flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>

                <div>
                  <h4 className="text-base font-bold text-white tracking-tight">
                    {p.title}
                  </h4>
                  <p className="text-xs text-brand font-medium mt-0.5">
                    {p.subtitle}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed mt-2.5">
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
