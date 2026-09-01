import Link from "next/link";
import { Building2, Trophy, IndianRupee, CreditCard, ArrowRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

export interface OrgLeaderboardItem {
  id: string;
  name: string;
  slug: string;
  dealStatus: string;
  tournamentsCount: number;
  verifiedTeamsCount: number;
  grossVolume: number;
  availableCredits: number;
  totalPurchasedCredits: number;
}

interface OrgLeaderboardCardProps {
  orgs: OrgLeaderboardItem[];
}

export function OrgLeaderboardCard({ orgs }: OrgLeaderboardCardProps) {
  const sortedOrgs = [...orgs].sort((a, b) => b.grossVolume - a.grossVolume || b.tournamentsCount - a.tournamentsCount);

  return (
    <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden font-sans">
      <div className="p-4 md:p-5 bg-zinc-950/70 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Building2 className="h-5 w-5 text-purple-400" />
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Partner Organizations Leaderboard
            </h3>
            <p className="text-[11px] text-zinc-500 font-mono">
              Top performing tenant esports organizations across the platform
            </p>
          </div>
        </div>
        <Link href="/admin/deals">
          <Button
            size="sm"
            variant="outline"
            className="border-zinc-800 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-white"
          >
            Manage All Deals <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-sans">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/40 text-[10px] uppercase font-mono tracking-wider text-zinc-400">
              <th className="p-3.5 pl-5">Rank & Organization</th>
              <th className="p-3.5 text-center">Status</th>
              <th className="p-3.5 text-center">Tournaments</th>
              <th className="p-3.5 text-center">Verified Teams</th>
              <th className="p-3.5 text-center">Gross Volume</th>
              <th className="p-3.5 text-center">Wallet Credits</th>
              <th className="p-3.5 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60 font-sans">
            {sortedOrgs.map((org, index) => (
              <tr key={org.id} className="hover:bg-zinc-900/30 transition-colors">
                <td className="p-3.5 pl-5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-mono font-black ${
                        index === 0
                          ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/40"
                          : index === 1
                          ? "bg-zinc-400/20 text-zinc-300 border border-zinc-500/40"
                          : index === 2
                          ? "bg-amber-700/20 text-amber-500 border border-amber-600/40"
                          : "text-zinc-600 font-mono"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-xs">{org.name}</h4>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        {org.slug}.skullbreaker.in
                      </p>
                    </div>
                  </div>
                </td>

                <td className="p-3.5 text-center">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded text-[10px] uppercase font-mono font-bold border ${
                      org.dealStatus === "active"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        : org.dealStatus === "pending"
                        ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                        : "bg-zinc-800 text-zinc-400 border-zinc-700"
                    }`}
                  >
                    {org.dealStatus}
                  </span>
                </td>

                <td className="p-3.5 text-center font-mono font-bold text-white">
                  {org.tournamentsCount}
                </td>

                <td className="p-3.5 text-center font-mono text-zinc-300">
                  {org.verifiedTeamsCount}
                </td>

                <td className="p-3.5 text-center font-mono font-bold text-emerald-400">
                  {formatCurrency(org.grossVolume)}
                </td>

                <td className="p-3.5 text-center font-mono">
                  <span className="text-purple-300 font-bold">{org.availableCredits}</span>
                  <span className="text-zinc-600 text-[10px]"> / {org.totalPurchasedCredits} bought</span>
                </td>

                <td className="p-3.5 pr-5 text-right">
                  <Link href={`/admin/deals/${org.id}`}>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs font-mono text-zinc-400 hover:text-white"
                    >
                      Inspect <ExternalLink className="h-3 w-3 ml-1" />
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}

            {sortedOrgs.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-zinc-500 font-mono text-xs">
                  No partner organizations registered yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
