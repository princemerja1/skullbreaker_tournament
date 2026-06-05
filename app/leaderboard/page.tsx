import { getLeaderboard, getSettings } from "@/lib/tournament";
import { LeaderboardTabs } from "@/components/leaderboard/leaderboard-tabs";
import { ShieldAlert, Sparkles } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 relative overflow-hidden">
      {/* Background Graphic Elements */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Page Header */}
      <div className="mb-10 text-center relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-3 animate-pulse-glow">
          <Sparkles className="h-3.5 w-3.5" />
          Live Standings
        </div>
        <h1 className="text-4xl sm:text-6xl font-teko uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-brand via-orange-500 to-yellow-500 leading-none">
          Tournament Leaderboard
        </h1>
        <p className="mt-2 text-zinc-400 max-w-xl mx-auto text-xs sm:text-sm">
          Scores are automatically calculated based on the standard 16-Team
          Match Point System.
        </p>
      </div>

      {/* Main Container */}
      <div className="relative z-10">
        {!settings.tournament_started ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/20 p-12 text-center bgmi-metallic-card">
            <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider font-orbitron">
              Tournament Not Started
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              The leaderboard will go live once the tournament begins. Enable
              the "Tournament Started" flag in the admin panel.
            </p>
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/20 p-12 text-center bgmi-metallic-card">
            <ShieldAlert className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-zinc-400 uppercase tracking-wider font-orbitron">
              No Data Available
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              Scores will appear after matches are played.
            </p>
          </div>
        ) : (
          <LeaderboardTabs entries={entries} settings={settings} />
        )}
      </div>
    </div>
  );
}
