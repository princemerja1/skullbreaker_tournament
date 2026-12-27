"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Search, Clock, CheckCircle2, AlertCircle, XCircle, ArrowRight, ExternalLink, Loader2 } from "lucide-react";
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
      <form onSubmit={handleSearch} className="p-3.5 sm:p-4 rounded-2xl border border-zinc-800 bg-zinc-950/80 shadow-2xl flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter subdomain (e.g. thunderbolt) or email..."
            required
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand"
          />
        </div>
        <Button
          type="submit"
          disabled={isPending || !query.trim()}
          className="bg-brand hover:bg-brand-hover text-white text-xs font-semibold whitespace-nowrap rounded-xl h-10 px-5"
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
        <div className="p-4 rounded-xl border border-red-900/40 bg-red-950/20 text-xs text-red-300 flex items-center gap-3">
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-950/90 shadow-2xl space-y-5 animate-in fade-in">
          <div className="flex items-start justify-between gap-4 border-b border-zinc-900 pb-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-zinc-500 block mb-1">
                Organization Application
              </span>
              <h3 className="text-xl font-bold text-white">
                {result.name}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Subdomain: <strong className="text-white">{result.slug}.charusat.ac.in</strong>
              </p>
            </div>

            <div>
              {result.dealStatus === "active" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Active & Live
                </span>
              ) : result.dealStatus === "pending" ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Clock className="h-3.5 w-3.5" /> Under Review
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                  <XCircle className="h-3.5 w-3.5" /> {result.dealStatus}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {result.dealStatus === "active" ? (
              <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-xl space-y-3 text-emerald-300">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>Your organization portal is approved and live!</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href={`/o/${result.slug}/admin`} className="flex-1 min-w-[140px]">
                    <Button size="sm" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs h-10 rounded-xl gap-1.5">
                      Open Admin Portal <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Link href={`/o/${result.slug}`} target="_blank" className="flex-1 min-w-[140px]">
                    <Button size="sm" variant="outline" className="w-full border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white text-xs h-10 rounded-xl gap-1.5">
                      View Public Site <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ) : result.dealStatus === "pending" ? (
              <div className="p-4 bg-amber-950/20 border border-amber-900/40 rounded-xl space-y-2 text-zinc-300">
                <div className="flex items-center gap-2 font-semibold text-amber-300">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <span>Application Under Review</span>
                </div>
                <p className="text-zinc-400 leading-relaxed text-xs">
                  Our operations team is currently reviewing your registration details for <strong>{result.slug}.charusat.ac.in</strong>. Typical review time is 2 to 4 hours.
                </p>
                <p className="text-[11px] text-zinc-500 pt-1">
                  Applied on: {new Date(result.createdAt).toLocaleDateString()}
                </p>
              </div>
            ) : (
              <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-xl text-zinc-300">
                <p className="font-semibold text-red-400">
                  Status: {result.dealStatus}
                </p>
                <p className="text-zinc-400 mt-1">
                  Please reach out to CHARUSAT SPOURAL business support on WhatsApp if you need assistance regarding this account.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
