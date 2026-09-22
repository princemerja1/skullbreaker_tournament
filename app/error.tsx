"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertOctagon, RotateCcw, Home, LifeBuoy } from "lucide-react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log exception for debugging / telemetry
    console.error("Critical Application Error:", error);
  }, [error]);

  return (
    <div className="relative min-h-[80vh] flex items-center justify-center px-4 py-16 overflow-hidden">
      {/* Background Accent Glow */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="w-[500px] h-[500px] bg-red-600/15 rounded-full blur-[130px] -translate-y-8" />
        <div className="absolute inset-0 grid-pattern opacity-30" />
      </div>

      <div className="relative z-10 max-w-lg w-full text-center">
        {/* Status Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/30 bg-red-950/40 text-red-400 text-xs font-semibold tracking-wider uppercase mb-6 shadow-sm">
          <AlertOctagon className="w-4 h-4 text-red-500 animate-pulse" />
          <span>System Failure (500)</span>
        </div>

        {/* Big Glitch / Error Header */}
        <div className="relative mb-4">
          <h1 className="text-7xl sm:text-8xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-neutral-200 to-neutral-700 select-none drop-shadow-2xl">
            500
          </h1>
        </div>

        <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white mb-3">
          Critical Match Interruption
        </h2>

        <p className="text-neutral-400 text-sm sm:text-base leading-relaxed mb-6 max-w-md mx-auto">
          An unexpected server-side malfunction interrupted this operation. Our engineering squad has been notified.
        </p>

        {/* Error Digest (if available in production) */}
        {error.digest && (
          <div className="mb-6 p-2 rounded bg-neutral-900/90 border border-neutral-800 text-xs font-mono text-neutral-400 max-w-xs mx-auto truncate">
            Error ID: <span className="text-neutral-200">{error.digest}</span>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-red-900/30 hover:shadow-red-700/50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Reconnecting</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-neutral-800 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-200 hover:text-white font-semibold text-sm transition-all duration-200"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home</span>
          </Link>
        </div>

        {/* Support Link */}
        <div className="mt-10 pt-6 border-t border-neutral-800/80 flex items-center justify-center gap-2 text-xs text-neutral-500">
          <LifeBuoy className="w-4 h-4 text-neutral-400" />
          <span>Need immediate assistance?</span>
          <Link href="/contact" className="text-red-400 hover:text-red-300 underline underline-offset-2 transition-colors">
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
