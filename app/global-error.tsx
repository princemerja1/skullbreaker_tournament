"use client";

import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalRootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0a0a] text-white min-h-screen flex items-center justify-center p-4 font-sans antialiased">
        <div className="max-w-md w-full text-center py-12">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-red-500 shadow-xl shadow-red-950/50">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <h1 className="text-3xl font-extrabold uppercase tracking-wide text-white mb-2 font-mono">
            Fatal System Error
          </h1>

          <p className="text-neutral-400 text-sm mb-6 leading-relaxed">
            The application encountered an unrecoverable failure in the root layout.
          </p>

          {error?.digest && (
            <p className="text-xs font-mono text-neutral-500 mb-6 bg-neutral-900 border border-neutral-800 p-2 rounded truncate">
              Digest: {error.digest}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.href = "/";
                }
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-sm font-semibold transition-all cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
