import { Trophy, CreditCard, Sparkles, Plus, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OrgWallet } from "@/types/org";

interface OrgWalletOverviewProps {
  wallet: OrgWallet | null;
  onOpenTopUp: () => void;
}

export function OrgWalletOverview({ wallet, onOpenTopUp }: OrgWalletOverviewProps) {
  const credits = wallet?.tournament_credits ?? 0;
  const purchased = wallet?.total_credits_purchased ?? 0;
  const used = wallet?.total_credits_used ?? 0;

  return (
    <div className="glass-card rounded-2xl p-6 md:p-8 border border-zinc-800 bg-gradient-to-r from-zinc-950 via-zinc-900/60 to-zinc-950 flex flex-col md:flex-row md:items-center justify-between gap-6 font-sans">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="bg-brand/10 border border-brand/30 text-brand text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded">
            Prepaid Wallet
          </span>
          <span className="text-zinc-500 text-xs font-mono">Pay-As-You-Go Credits</span>
        </div>

        <div className="flex items-baseline gap-3">
          <h2 className="text-4xl sm:text-5xl font-black text-white font-mono">
            {credits}
          </h2>
          <span className="text-base text-zinc-400 font-bold uppercase tracking-wider">
            {credits === 1 ? "Tournament Credit" : "Tournament Credits"} Available
          </span>
        </div>

        <p className="text-xs text-zinc-400 max-w-md">
          {credits > 0
            ? "Your organization is active and ready to host tournaments. 1 credit is consumed per championship."
            : "You have 0 tournament credits remaining. Top up your wallet to launch your next tournament."}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
        {/* Usage Stats pill */}
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-3 px-4 flex items-center gap-6 font-mono text-xs">
          <div>
            <p className="text-[10px] text-zinc-500 uppercase">Total Bought</p>
            <p className="text-sm font-bold text-zinc-200 mt-0.5">{purchased}</p>
          </div>
          <div className="border-l border-zinc-800 pl-6">
            <p className="text-[10px] text-zinc-500 uppercase">Tournaments Hosted</p>
            <p className="text-sm font-bold text-brand mt-0.5">{used}</p>
          </div>
        </div>

        <Button
          onClick={onOpenTopUp}
          className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs h-11 px-6 shadow-lg shadow-brand/20 gap-2 shrink-0"
        >
          <Plus className="h-4 w-4" /> Top Up Credits
        </Button>
      </div>
    </div>
  );
}
