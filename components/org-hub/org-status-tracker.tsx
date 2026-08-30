"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Search, Building2, Clock, CheckCircle2, AlertCircle, XCircle, ArrowRight, ShieldCheck, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkOrgApplicationStatus } from "@/app/actions/org-billing";

export function OrgStatusTracker() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setErrorMsg(null);
    setResult(null);

    startTransition(async () => {
      try {
        const res = await checkOrgApplicationStatus(query);
        if (!res.found) {
          setErrorMsg(res.message || "No organization application found.");
        } else {
          setResult(res);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to check status. Please try again.");
      }
    });
  };

  return (
    <div className="w-full max-w-xl mx-auto space-y-6">
      <form onSubmit={handleSearch} className="glass-card p-4 rounded-xl border border-zinc-800 bg-zinc-950/80 shadow-2xl flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter subdomain (e.g. thunderbolt) or email..."
            required
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand font-mono"
          />
        </div>
        <Button
          type="submit"
          disabled={isPending || !query.trim()}
          className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap"
        >
          {isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> Checking...
            </>
          ) : (
            "Check Status"
          )}
        </Button>
      </form>

      {errorMsg && (
        <div className="glass-card p-4 rounded-xl border border-red-900/40 bg-red-950/20 text-xs text-red-300 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="glass-card p-6 rounded-xl border border-zinc-800 bg-zinc-950/90 shadow-2xl space-y-5 animate-in fade-in">
          <div className="flex items-start justify-between gap-4 border-b border-zinc-900 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1">
                Organization Application
              </span>
              <h3 className="text-xl font-bold uppercase text-white tracking-wider">
                {result.name}
              </h3>
              <p className="text-xs font-mono text-zinc-400 mt-0.5">
                Subdomain: <strong className="text-brand">{result.slug}.skullbreaker.in</strong>
              </p>
            </div>

            <div>
              {result.dealStatus === "active" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="h-4 w-4" /> Active & Live
                </span>
              ) : result.dealStatus === "pending" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Clock className="h-4 w-4" /> Under Review
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-500/10 text-red-400 border border-red-500/20">
                  <XCircle className="h-4 w-4" /> {result.dealStatus}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {result.dealStatus === "active" ? (
              <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-lg space-y-3 text-emerald-300">
                <p className="font-semibold">
                  🎉 Your esports organization portal is approved and live!
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={`/o/${result.slug}/admin`} className="flex-1 min-w-[140px]">
                    <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs gap-1.5">
                      Open Admin Portal <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Link href={`/o/${result.slug}`} target="_blank" className="flex-1 min-w-[140px]">
                    <Button size="sm" variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white font-mono text-xs gap-1.5">
                      View Public Site <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ) : result.dealStatus === "pending" ? (
              <div className="p-4 bg-amber-950/20 border border-amber-900/40 rounded-lg space-y-2 text-zinc-300">
                <p className="font-semibold text-amber-300">
                  ⏳ Application Under Verification
                </p>
                <p className="text-zinc-400 leading-relaxed">
                  Our operations team is currently reviewing your registration details for <strong>{result.slug}.skullbreaker.in</strong>. Typical review time is 2-6 hours.
                </p>
                <p className="text-[11px] text-zinc-500 font-mono pt-1">
                  Applied on: {new Date(result.createdAt).toLocaleDateString()}
                </p>
              </div>
            ) : (
              <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-lg text-zinc-300">
                <p className="font-semibold text-red-400">
                  Status: {result.dealStatus.toUpperCase()}
                </p>
                <p className="text-zinc-400 mt-1">
                  Please reach out to SkullBreaker business support on WhatsApp or email if you need assistance regarding this organization account.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
