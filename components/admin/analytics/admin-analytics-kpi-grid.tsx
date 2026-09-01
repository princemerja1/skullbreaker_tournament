import {
  IndianRupee,
  Users,
  Trophy,
  Activity,
  Building2,
  TrendingUp,
  CreditCard,
  Percent,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface AdminAnalyticsKpiGridProps {
  grossVolume: number;
  prepaidRevenue: number;
  totalVerifiedTeams: number;
  totalPendingTeams: number;
  totalRejectedTeams: number;
  totalTournaments: number;
  activeOrgsCount: number;
  totalOrgsCount: number;
  activeMatchesCount: number;
  walletCreditsInCirculation: number;
}

export function AdminAnalyticsKpiGrid({
  grossVolume,
  prepaidRevenue,
  totalVerifiedTeams,
  totalPendingTeams,
  totalRejectedTeams,
  totalTournaments,
  activeOrgsCount,
  totalOrgsCount,
  activeMatchesCount,
  walletCreditsInCirculation,
}: AdminAnalyticsKpiGridProps) {
  const totalRegistrations = totalVerifiedTeams + totalPendingTeams + totalRejectedTeams;
  const conversionRate =
    totalRegistrations > 0 ? Math.round((totalVerifiedTeams / totalRegistrations) * 100) : 0;
  const arpt =
    totalTournaments > 0 ? Math.round((grossVolume + prepaidRevenue) / totalTournaments) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 font-sans">
      {/* 1. Gross Volume Processed */}
      <div className="glass-card p-5 border-t-4 border-t-emerald-500 rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Gross Volume (All Tourneys)
            </p>
            <h3 className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
              {formatCurrency(grossVolume)}
            </h3>
          </div>
          <div className="p-2.5 bg-emerald-500/10 rounded-lg text-emerald-400">
            <IndianRupee className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">
          {totalVerifiedTeams} verified team entries
        </p>
      </div>

      {/* 2. Prepaid Pack Sales */}
      <div className="glass-card p-5 border-t-4 border-t-purple-500 rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Prepaid Credits Sales
            </p>
            <h3 className="text-2xl font-bold text-purple-300 mt-1 font-mono">
              {formatCurrency(prepaidRevenue)}
            </h3>
          </div>
          <div className="p-2.5 bg-purple-500/10 rounded-lg text-purple-400">
            <CreditCard className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">
          {walletCreditsInCirculation} credits active in wallets
        </p>
      </div>

      {/* 3. Partner Organizations */}
      <div className="glass-card p-5 border-t-4 border-t-blue-500 rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Partner Organizations
            </p>
            <h3 className="text-2xl font-bold text-white mt-1 font-mono">
              {activeOrgsCount}{" "}
              <span className="text-xs text-zinc-500 font-normal">/ {totalOrgsCount} Total</span>
            </h3>
          </div>
          <div className="p-2.5 bg-blue-500/10 rounded-lg text-blue-400">
            <Building2 className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">
          {totalOrgsCount - activeOrgsCount} pending / draft deals
        </p>
      </div>

      {/* 4. Total Tournaments Hosted */}
      <div className="glass-card p-5 border-t-4 border-t-brand rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Total Tournaments
            </p>
            <h3 className="text-2xl font-bold text-white mt-1 font-mono">{totalTournaments}</h3>
          </div>
          <div className="p-2.5 bg-brand/10 rounded-lg text-brand">
            <Trophy className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">Platform-wide championships</p>
      </div>

      {/* 5. Team Conversion Efficiency */}
      <div className="glass-card p-5 border-t-4 border-t-yellow-500 rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Verification Conversion
            </p>
            <h3 className="text-2xl font-bold text-yellow-400 mt-1 font-mono">{conversionRate}%</h3>
          </div>
          <div className="p-2.5 bg-yellow-500/10 rounded-lg text-yellow-400">
            <Percent className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">
          {totalPendingTeams} pending • {totalRejectedTeams} rejected
        </p>
      </div>

      {/* 6. Average Revenue Per Tournament */}
      <div className="glass-card p-5 border-t-4 border-t-teal-500 rounded-xl">
        <div className="flex justify-between items-start mb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
              Avg Rev / Tournament
            </p>
            <h3 className="text-2xl font-bold text-teal-300 mt-1 font-mono">
              {formatCurrency(arpt)}
            </h3>
          </div>
          <div className="p-2.5 bg-teal-500/10 rounded-lg text-teal-400">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <p className="text-[10px] text-zinc-400 font-mono">
          {activeMatchesCount} matches currently active
        </p>
      </div>
    </div>
  );
}
