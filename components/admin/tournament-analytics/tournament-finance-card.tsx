import {
  Users,
  IndianRupee,
  Trophy,
  CheckCircle2,
  Clock3,
  XCircle,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface TournamentFinanceCardProps {
  entryFee: number;
  prizePool: string | null;
  costOfOrganising?: number | null;
  maxTeams: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  disqualifiedCount: number;
  totalPlayersCount: number;
}

export function TournamentFinanceCard({
  entryFee,
  prizePool,
  costOfOrganising = 0,
  maxTeams,
  verifiedCount,
  pendingCount,
  rejectedCount,
  disqualifiedCount,
  totalPlayersCount,
}: TournamentFinanceCardProps) {
  const totalApplications = verifiedCount + pendingCount + rejectedCount;
  const fillRate = maxTeams > 0 ? Math.min(100, Math.round((verifiedCount / maxTeams) * 100)) : 0;
  const grossCollected = verifiedCount * entryFee;

  // Extract numerical prize pool if possible (e.g. ₹50,000 -> 50000)
  const numericPrize = parseInt((prizePool || "").replace(/[^0-9]/g, "")) || 0;
  const organisingCost = Number(costOfOrganising) || 0;
  const netMargin = grossCollected - (numericPrize + organisingCost);

  return (
    <div className="space-y-6 font-sans">
      {/* 5 Financial & Slot Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* 1. Slot Fill Rate */}
        <div className="glass-card p-5 border-t-4 border-t-brand rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
                Slot Fill Rate
              </p>
              <h3 className="text-2xl font-bold text-white mt-1 font-mono">{fillRate}%</h3>
            </div>
            <div className="p-2 bg-brand/10 rounded-lg text-brand">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="h-2 w-full bg-zinc-900 rounded-full overflow-hidden">
            <div
              style={{ width: `${fillRate}%` }}
              className="h-full bg-brand transition-all duration-500 rounded-full"
            />
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">
            {verifiedCount} / {maxTeams} verified slots
          </p>
        </div>

        {/* 2. Gross Entry Revenue */}
        <div className="glass-card p-5 border-t-4 border-t-emerald-500 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
                Gross Entry Fees
              </p>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
                {formatCurrency(grossCollected)}
              </h3>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">
            ₹{entryFee} per squad entry
          </p>
        </div>

        {/* 3. Prize Pool Commitment */}
        <div className="glass-card p-5 border-t-4 border-t-yellow-500 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
                Prize Pool
              </p>
              <h3 className="text-2xl font-bold text-yellow-400 mt-1 font-mono">
                {prizePool || "TBA"}
              </h3>
            </div>
            <div className="p-2 bg-yellow-500/10 rounded-lg text-yellow-400">
              <Trophy className="h-4 w-4" />
            </div>
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">
            {numericPrize > 0 ? formatCurrency(numericPrize) : "Custom distribution"}
          </p>
        </div>

        {/* 4. Organising Cost */}
        <div className="glass-card p-5 border-t-4 border-t-orange-500 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
                Organising Cost
              </p>
              <h3 className="text-2xl font-bold text-orange-400 mt-1 font-mono">
                {formatCurrency(organisingCost)}
              </h3>
            </div>
            <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">
            Direct operational expenses
          </p>
        </div>

        {/* 5. Net Organizer Profit */}
        <div className="glass-card p-5 border-t-4 border-t-teal-500 rounded-xl space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
                Net Profit / Margin
              </p>
              <h3 className={`text-2xl font-bold font-mono mt-1 ${netMargin >= 0 ? "text-teal-300" : "text-red-400"}`}>
                {formatCurrency(netMargin)}
              </h3>
            </div>
            <div className="p-2 bg-teal-500/10 rounded-lg text-teal-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="text-[10px] text-zinc-400 font-mono">
            After prizes & organising cost
          </p>
        </div>
      </div>

      {/* Verification Status Breakdown Banner */}
      <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h4 className="text-xs font-bold uppercase text-white tracking-wider">
            Registration & Payment Pipeline Breakdown
          </h4>
          <span className="text-xs font-mono text-zinc-400">
            {totalApplications} total applications submitted
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
            <div className="flex items-center gap-1 text-emerald-400 text-xs font-mono font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Verified
            </div>
            <p className="text-xl font-bold text-white font-mono mt-1">{verifiedCount}</p>
          </div>

          <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="flex items-center gap-1 text-yellow-400 text-xs font-mono font-bold">
              <Clock3 className="h-3.5 w-3.5" /> In Review
            </div>
            <p className="text-xl font-bold text-white font-mono mt-1">{pendingCount}</p>
          </div>

          <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-lg">
            <div className="flex items-center gap-1 text-zinc-400 text-xs font-mono font-bold">
              <XCircle className="h-3.5 w-3.5" /> Rejected
            </div>
            <p className="text-xl font-bold text-white font-mono mt-1">{rejectedCount}</p>
          </div>

          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <div className="flex items-center gap-1 text-red-400 text-xs font-mono font-bold">
              <AlertTriangle className="h-3.5 w-3.5" /> Disqualified
            </div>
            <p className="text-xl font-bold text-white font-mono mt-1">{disqualifiedCount}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
