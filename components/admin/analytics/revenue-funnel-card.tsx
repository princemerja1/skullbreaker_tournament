import {
  Gamepad2,
  CheckCircle2,
  Clock3,
  XCircle,
  PieChart,
  Layers,
  Sparkles,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface GameStat {
  game: string;
  tournamentsCount: number;
  teamsCount: number;
  grossVolume: number;
  percentage: number;
}

interface RevenueFunnelCardProps {
  totalRegistrations: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  gameStats: GameStat[];
  coreTournamentsCount: number;
  orgTournamentsCount: number;
}

export function RevenueFunnelCard({
  totalRegistrations,
  verifiedCount,
  pendingCount,
  rejectedCount,
  gameStats,
  coreTournamentsCount,
  orgTournamentsCount,
}: RevenueFunnelCardProps) {
  const verifiedPct =
    totalRegistrations > 0 ? Math.round((verifiedCount / totalRegistrations) * 100) : 0;
  const pendingPct =
    totalRegistrations > 0 ? Math.round((pendingCount / totalRegistrations) * 100) : 0;
  const rejectedPct =
    totalRegistrations > 0 ? Math.round((rejectedCount / totalRegistrations) * 100) : 0;

  const totalTourneys = coreTournamentsCount + orgTournamentsCount;
  const corePct = totalTourneys > 0 ? Math.round((coreTournamentsCount / totalTourneys) * 100) : 0;
  const orgPct = totalTourneys > 0 ? Math.round((orgTournamentsCount / totalTourneys) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 font-sans">
      {/* 1. Registration & Payment Conversion Funnel */}
      <div className="lg:col-span-6 glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-brand" />
            <h3 className="text-sm font-bold uppercase text-white tracking-wider">
              Registration & Verification Funnel
            </h3>
          </div>
          <span className="text-xs font-mono text-zinc-400 font-bold">
            {totalRegistrations} Total Applications
          </span>
        </div>

        {/* Visual Stacked Progress Bar */}
        <div className="space-y-2">
          <div className="h-4 w-full bg-zinc-900 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${verifiedPct}%` }}
              className="bg-emerald-500 transition-all duration-500 hover:opacity-90"
              title={`Verified: ${verifiedCount} (${verifiedPct}%)`}
            />
            <div
              style={{ width: `${pendingPct}%` }}
              className="bg-yellow-500 transition-all duration-500 hover:opacity-90"
              title={`Pending: ${pendingCount} (${pendingPct}%)`}
            />
            <div
              style={{ width: `${rejectedPct}%` }}
              className="bg-red-500 transition-all duration-500 hover:opacity-90"
              title={`Rejected: ${rejectedCount} (${rejectedPct}%)`}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-zinc-400">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Status Metrics Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold font-mono uppercase">
              <CheckCircle2 className="h-3.5 w-3.5" /> Verified
            </div>
            <p className="text-2xl font-black text-white font-mono">{verifiedCount}</p>
            <p className="text-[10px] text-emerald-400/80 font-mono">{verifiedPct}% pass rate</p>
          </div>

          <div className="p-3.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-yellow-400 text-xs font-bold font-mono uppercase">
              <Clock3 className="h-3.5 w-3.5" /> In Review
            </div>
            <p className="text-2xl font-black text-white font-mono">{pendingCount}</p>
            <p className="text-[10px] text-yellow-400/80 font-mono">{pendingPct}% queue backlog</p>
          </div>

          <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl space-y-1">
            <div className="flex items-center gap-1.5 text-red-400 text-xs font-bold font-mono uppercase">
              <XCircle className="h-3.5 w-3.5" /> Rejected
            </div>
            <p className="text-2xl font-black text-white font-mono">{rejectedCount}</p>
            <p className="text-[10px] text-red-400/80 font-mono">{rejectedPct}% failed checks</p>
          </div>
        </div>

        {/* Platform Core vs Tenant Tournament Split */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-zinc-400 uppercase font-bold">Tournament Host Distribution</span>
            <span className="text-white font-bold">{totalTourneys} Total</span>
          </div>
          <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${corePct}%` }}
              className="bg-brand transition-all"
              title={`CHARUSAT SPOURAL Core: ${coreTournamentsCount}`}
            />
            <div
              style={{ width: `${orgPct}%` }}
              className="bg-purple-500 transition-all"
              title={`Partner Orgs: ${orgTournamentsCount}`}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand" /> CHARUSAT SPOURAL Core ({coreTournamentsCount})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-purple-500" /> Partner Orgs ({orgTournamentsCount})
            </span>
          </div>
        </div>
      </div>

      {/* 2. Game Title Distribution & Gross Share */}
      <div className="lg:col-span-6 glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-brand" />
            <h3 className="text-sm font-bold uppercase text-white tracking-wider">
              Game Ecosystem & Revenue Share
            </h3>
          </div>
          <span className="text-xs font-mono text-zinc-400 font-bold">
            {gameStats.length} Active Titles
          </span>
        </div>

        <div className="space-y-4">
          {gameStats.map((item, idx) => (
            <div key={idx} className="space-y-1.5 p-3 rounded-lg bg-zinc-900/40 border border-zinc-800/60">
              <div className="flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-brand" />
                  <span className="font-bold text-white uppercase">{item.game}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({item.tournamentsCount} Tournaments • {item.teamsCount} Squads)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400 font-bold">
                    {formatCurrency(item.grossVolume)}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-bold px-1.5 py-0.5 rounded bg-zinc-800">
                    {item.percentage}%
                  </span>
                </div>
              </div>

              <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden">
                <div
                  style={{ width: `${item.percentage}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    idx === 0
                      ? "bg-brand"
                      : idx === 1
                      ? "bg-purple-500"
                      : idx === 2
                      ? "bg-blue-500"
                      : "bg-emerald-500"
                  }`}
                />
              </div>
            </div>
          ))}

          {gameStats.length === 0 && (
            <p className="text-zinc-500 text-xs font-mono text-center py-8">
              No tournament game data recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
