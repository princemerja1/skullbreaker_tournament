"use client";

import { useEffect, useRef } from "react";
import { Building2, Trophy, Users2, ShieldCheck } from "lucide-react";
import gsap from "gsap";

interface PlatformStatsProps {
  stats: {
    orgsCount: number;
    tournamentsCount: number;
    teamsCount: number;
  };
}

export function OrgStatsStrip({ stats }: PlatformStatsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const orgsNumRef = useRef<HTMLSpanElement>(null);
  const tournamentsNumRef = useRef<HTMLSpanElement>(null);
  const teamsNumRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Exact live database counts with zero fake numbers
    const realOrgs = stats.orgsCount || 0;
    const realTournaments = stats.tournamentsCount || 0;
    const realTeams = stats.teamsCount || 0;

    const ctx = gsap.context(() => {
      const counts = { orgs: 0, tourneys: 0, teams: 0 };

      gsap.to(counts, {
        orgs: realOrgs,
        tourneys: realTournaments,
        teams: realTeams,
        duration: 1.5,
        ease: "power2.out",
        onUpdate: () => {
          if (orgsNumRef.current) orgsNumRef.current.textContent = `${Math.floor(counts.orgs)}`;
          if (tournamentsNumRef.current) tournamentsNumRef.current.textContent = `${Math.floor(counts.tourneys)}`;
          if (teamsNumRef.current) teamsNumRef.current.textContent = `${Math.floor(counts.teams).toLocaleString()}`;
        },
      });
    }, stripRef);

    return () => ctx.revert();
  }, [stats]);

  return (
    <section ref={stripRef} className="py-4 sm:py-8 px-3 sm:px-4 max-w-6xl mx-auto font-sans">
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-4 sm:p-6 md:p-8 backdrop-blur-sm shadow-xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-6 items-stretch">
          {/* Stat 1: Real Active Orgs */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 p-3 sm:p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60 justify-center sm:justify-start">
            <div className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl bg-brand/10 border border-brand/20 text-brand flex items-center justify-center shrink-0">
              <Building2 className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                <span ref={orgsNumRef}>{stats.orgsCount}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 font-medium leading-tight mt-0.5">
                Esports Orgs
              </p>
            </div>
          </div>

          {/* Stat 2: Real Tournaments Hosted */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 p-3 sm:p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60 justify-center sm:justify-start">
            <div className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Trophy className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                <span ref={tournamentsNumRef}>{stats.tournamentsCount}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 font-medium leading-tight mt-0.5">
                Tournaments
              </p>
            </div>
          </div>

          {/* Stat 3: Real Squads Registered */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 p-3 sm:p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60 justify-center sm:justify-start">
            <div className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Users2 className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                <span ref={teamsNumRef}>{stats.teamsCount.toLocaleString()}</span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 font-medium leading-tight mt-0.5">
                Squads Registered
              </p>
            </div>
          </div>

          {/* Stat 4: Direct Payout Policy */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-4 p-3 sm:p-3.5 rounded-xl bg-zinc-900/40 border border-zinc-800/60 justify-center sm:justify-start">
            <div className="h-9 w-9 sm:h-12 sm:w-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4 sm:h-6 sm:w-6" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl md:text-3xl font-extrabold text-emerald-400 tracking-tight">
                0%
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-400 font-medium leading-tight mt-0.5">
                Commission
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
