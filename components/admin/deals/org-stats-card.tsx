import { Trophy, Users, IndianRupee, TrendingUp, CheckCircle2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface OrgStatsProps {
  tournamentsCount: number;
  activeTournamentsCount: number;
  totalTeamsCount: number;
  verifiedTeamsCount: number;
  totalGrossVolume: number;
  commissionRate?: number;
}

export function OrgStatsCard({
  tournamentsCount,
  activeTournamentsCount,
  totalTeamsCount,
  verifiedTeamsCount,
  totalGrossVolume,
  commissionRate = 0,
}: OrgStatsProps) {
  const estimatedPlatformShare = (totalGrossVolume * (commissionRate || 0)) / 100;
  const estimatedOrgPayout = totalGrossVolume - estimatedPlatformShare;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Gross Revenue */}
      <div className="glass-card p-4 rounded-xl border border-zinc-800 border-t-2 border-t-brand">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-mono mb-1">
          <span>Gross Entry Volume</span>
          <IndianRupee className="h-3.5 w-3.5 text-brand" />
        </div>
        <p className="text-2xl font-bold text-white font-mono">
          {formatCurrency(totalGrossVolume)}
        </p>
        {commissionRate > 0 && (
          <p className="text-[10px] text-zinc-500 font-mono mt-1">
            Platform ({commissionRate}%): {formatCurrency(estimatedPlatformShare)}
          </p>
        )}
      </div>

      {/* Verified Teams */}
      <div className="glass-card p-4 rounded-xl border border-zinc-800 border-t-2 border-t-emerald-500">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-mono mb-1">
          <span>Verified Teams</span>
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
        </div>
        <p className="text-2xl font-bold text-emerald-400 font-mono">
          {verifiedTeamsCount}
        </p>
        <p className="text-[10px] text-zinc-500 font-mono mt-1">
          {totalTeamsCount} total registrations
        </p>
      </div>

      {/* Tournaments */}
      <div className="glass-card p-4 rounded-xl border border-zinc-800 border-t-2 border-t-blue-500">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-mono mb-1">
          <span>Tournaments</span>
          <Trophy className="h-3.5 w-3.5 text-blue-400" />
        </div>
        <p className="text-2xl font-bold text-white font-mono">
          {tournamentsCount}
        </p>
        <p className="text-[10px] text-zinc-500 font-mono mt-1">
          {activeTournamentsCount} currently live/registering
        </p>
      </div>

      {/* Fill Rate */}
      <div className="glass-card p-4 rounded-xl border border-zinc-800 border-t-2 border-t-purple-500">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-mono mb-1">
          <span>Conversion Rate</span>
          <TrendingUp className="h-3.5 w-3.5 text-purple-400" />
        </div>
        <p className="text-2xl font-bold text-purple-300 font-mono">
          {totalTeamsCount > 0 ? Math.round((verifiedTeamsCount / totalTeamsCount) * 100) : 0}%
        </p>
        <p className="text-[10px] text-zinc-500 font-mono mt-1">
          Payment completion rate
        </p>
      </div>
    </div>
  );
}
