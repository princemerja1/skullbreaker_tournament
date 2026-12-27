import Link from "next/link";
import { ShieldAlert, Home, Trophy } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative min-h-[80vh] flex items-center justify-center px-4 py-16 overflow-hidden">
      {/* Background Decorative Glow */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div className="w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px] -translate-y-12" />
        <div className="absolute inset-0 grid-pattern opacity-30" />
      </div>

      <div className="relative z-10 max-w-xl w-full text-center">
        {/* Visual Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-semibold tracking-wider uppercase mb-6 shadow-sm shadow-red-950">
          <ShieldAlert className="w-4 h-4 text-red-500" />
          <span>Area Out of Bounds</span>
        </div>

        {/* Large 404 Display */}
        <div className="relative mb-4">
          <h1 className="text-8xl sm:text-9xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-neutral-200 to-neutral-700 select-none drop-shadow-2xl">
            404
          </h1>
          <div className="absolute -inset-1 text-8xl sm:text-9xl font-extrabold tracking-tighter text-red-500/10 select-none blur-lg -z-10">
            404
          </div>
        </div>

        {/* Title & Description */}
        <h2 className="text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white mb-3">
          Mission Aborted: Target Not Found
        </h2>
        <p className="text-neutral-400 text-sm sm:text-base leading-relaxed mb-8 max-w-md mx-auto">
          The zone, bracket, or page you are searching for has rotated out of schedule, or the coordinates were mistyped.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-red-900/30 hover:shadow-red-700/50 group"
          >
            <Home className="w-4 h-4 transition-transform group-hover:-translate-y-0.5" />
            <span>Return to Base</span>
          </Link>
          <Link
            href="/tournaments"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-neutral-800 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-200 hover:text-white font-semibold text-sm transition-all duration-200"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Browse Tournaments</span>
          </Link>
        </div>

        {/* Secondary Quick Links */}
        <div className="mt-12 pt-8 border-t border-neutral-800/80 flex items-center justify-center gap-6 text-xs text-neutral-500">
          <Link href="/rules" className="hover:text-neutral-300 transition-colors">
            Official Rules
          </Link>
          <span>•</span>
          <Link href="/fairplay" className="hover:text-neutral-300 transition-colors">
            Fair Play
          </Link>
          <span>•</span>
          <Link href="/contact" className="hover:text-neutral-300 transition-colors">
            Support Center
          </Link>
        </div>
      </div>
    </div>
  );
}
