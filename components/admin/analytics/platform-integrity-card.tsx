import { ShieldAlert, ShieldCheck, Tv, Clock, AlertTriangle, UserX } from "lucide-react";

interface PlatformIntegrityCardProps {
  bannedEntitiesCount: number;
  pendingVerificationsCount: number;
  totalDisqualifiedTeamsCount: number;
  obsEnabledOrgsCount: number;
  totalOrgsCount: number;
}

export function PlatformIntegrityCard({
  bannedEntitiesCount,
  pendingVerificationsCount,
  totalDisqualifiedTeamsCount,
  obsEnabledOrgsCount,
  totalOrgsCount,
}: PlatformIntegrityCardProps) {
  const obsAdoptionRate =
    totalOrgsCount > 0 ? Math.round((obsEnabledOrgsCount / totalOrgsCount) * 100) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans">
      {/* 1. Fair Play & Anti-Cheat Protection */}
      <div className="glass-card p-5 border border-zinc-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Anti-Cheat & Blacklist
            </h4>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Active
          </span>
        </div>
        <div className="flex justify-between items-baseline pt-1">
          <div>
            <p className="text-2xl font-bold font-mono text-white">{bannedEntitiesCount}</p>
            <p className="text-[10px] text-zinc-400 font-mono">Banned players / devices</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold font-mono text-red-400">{totalDisqualifiedTeamsCount}</p>
            <p className="text-[10px] text-zinc-500 font-mono">Platform-wide DQs</p>
          </div>
        </div>
      </div>

      {/* 2. Verification Turnaround Queue */}
      <div className="glass-card p-5 border border-zinc-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-yellow-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Operations Backlog
            </h4>
          </div>
          <span
            className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold border ${
              pendingVerificationsCount > 10
                ? "bg-red-500/10 text-red-400 border-red-500/20"
                : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
            }`}
          >
            {pendingVerificationsCount > 10 ? "Action Needed" : "Optimal"}
          </span>
        </div>
        <div className="pt-1">
          <p className="text-2xl font-bold font-mono text-yellow-400">
            {pendingVerificationsCount} Teams
          </p>
          <p className="text-[10px] text-zinc-400 font-mono">
            Awaiting manual screenshot & UTR confirmation
          </p>
        </div>
      </div>

      {/* 3. Broadcast Stream Tech Adoption */}
      <div className="glass-card p-5 border border-zinc-800 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tv className="h-5 w-5 text-brand" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              OBS Overlays Adoption
            </h4>
          </div>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold bg-brand/10 text-brand border border-brand/20">
            {obsAdoptionRate}% Orgs
          </span>
        </div>
        <div className="pt-1">
          <p className="text-2xl font-bold font-mono text-white">
            {obsEnabledOrgsCount} <span className="text-xs text-zinc-500 font-normal">/ {totalOrgsCount} Orgs</span>
          </p>
          <p className="text-[10px] text-zinc-400 font-mono">
            Have live animated broadcast graphics enabled
          </p>
        </div>
      </div>
    </div>
  );
}
