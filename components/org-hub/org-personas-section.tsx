"use client";

import { GraduationCap, Users2, MonitorPlay, Gamepad2, Trophy, Radio } from "lucide-react";

const PERSONAS = [
  {
    icon: GraduationCap,
    title: "Colleges & Campus Festivals",
    subtitle: "Inter-College & Annual Campus Cups",
    desc: "Host smooth campus tournaments without messy paper lists. Instant student roster verification, clear schedule brackets, and transparent prize distribution.",
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/25",
    topAccent: "border-t-blue-500/60",
    badgeColor: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  },
  {
    icon: Users2,
    title: "Esports Clans & Guilds",
    subtitle: "Weekly Paid Scrims & Community Cups",
    desc: "Build community loyalty and generate sustainable revenue by hosting weekly scrims and tournaments under your clan's emblem.",
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/25",
    topAccent: "border-t-orange-500/60",
    badgeColor: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  },
  {
    icon: MonitorPlay,
    title: "Gaming Cafes & LAN Arenas",
    subtitle: "Weekend Showdowns & Cafe Leagues",
    desc: "Collect entry fees with zero friction, automate slot allocation for PC and mobile titles, and display live standings on cafe screens.",
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/25",
    topAccent: "border-t-emerald-500/60",
    badgeColor: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    icon: Radio,
    title: "Streamers & Casters",
    subtitle: "Subscriber Leagues & Creator Showmatches",
    desc: "Elevate your YouTube/Twitch broadcast with animated OBS stream graphics, MVP popups, and automated leaderboard transitions.",
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/25",
    topAccent: "border-t-purple-500/60",
    badgeColor: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  },
  {
    icon: Trophy,
    title: "Tournament Organizers",
    subtitle: "Scalable Esports Business Infrastructure",
    desc: "Host multiple concurrent tournaments with zero operational friction. Keep 100% of your player entry fees without platform cuts.",
    color: "text-brand",
    bgColor: "bg-brand/10",
    borderColor: "border-brand/25",
    topAccent: "border-t-brand/60",
    badgeColor: "text-brand bg-brand/10 border-brand/20",
  },
  {
    icon: Gamepad2,
    title: "Academies & Bootcamps",
    subtitle: "Scouting & Competitive Training",
    desc: "Track player kill statistics, analyze team consistency across multi-day matches, and scout rising talent with reliable data.",
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/25",
    topAccent: "border-t-amber-500/60",
    badgeColor: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
];

export function OrgPersonasSection() {
  return (
    <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-7xl mx-auto font-sans">
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16 space-y-2.5 sm:space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Built for the Gaming Community
        </span>
        <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white">
          Who uses CHARUSAT SPOURAL?
        </h3>
        <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          From student organizers hosting their first campus cup to established gaming clans running weekly competitive scrims.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {PERSONAS.map((p, i) => {
          const Icon = p.icon;
          return (
            <div
              key={i}
              className={`p-5 sm:p-7 rounded-2xl border border-zinc-800 border-t-2 ${p.topAccent} bg-zinc-950/70 hover:border-zinc-700 transition-all flex flex-col justify-between shadow-sm group`}
            >
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between">
                  <div className={`h-11 w-11 sm:h-12 sm:w-12 rounded-2xl ${p.bgColor} ${p.borderColor} border flex items-center justify-center ${p.color}`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <span className={`text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full font-semibold border ${p.badgeColor}`}>
                    {p.subtitle.split("&")[0]}
                  </span>
                </div>

                <div>
                  <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    {p.title}
                  </h4>
                  <p className={`text-xs font-semibold mt-0.5 ${p.color}`}>
                    {p.subtitle}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed mt-2.5 sm:mt-3">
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
