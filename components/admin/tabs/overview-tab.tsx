import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Settings } from "@/types";

interface OverviewTabProps {
  settings: Settings;
  registeredCount: number;
  totalRevenue: number;
}

export function OverviewTab({ settings, registeredCount, totalRevenue }: OverviewTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Overview</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Teams</p>
            <p className="text-2xl font-bold">{registeredCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Slots Remaining</p>
            <p className="text-2xl font-bold text-brand">
              {Math.max(0, settings.max_teams - registeredCount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Revenue</p>
            <p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Status</p>
            <p className="text-2xl font-bold capitalize">
              {settings.tournament_status}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Tournament Started</p>
            <p className="text-2xl font-bold">
              {settings.tournament_started ? "Live" : "Upcoming"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 border-t border-zinc-800 pt-8">
        <h3 className="text-xl font-bold text-white mb-4">OBS Browser Overlays</h3>
        <p className="text-sm text-zinc-400 mb-6">
          Copy these URLs and add them as a "Browser" source in OBS Studio. Set width to 1920 and height to 1080.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Leaderboard Overlay</p>
              <a href="/leaderboard/overlay" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay</span>
            </CardContent>
          </Card>
          
          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Starting Soon / Teams</p>
              <a href="/leaderboard/overlay/starting-soon" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/starting-soon</span>
            </CardContent>
          </Card>

          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">MVP / Top Fragger</p>
              <a href="/leaderboard/overlay/mvp" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/mvp</span>
            </CardContent>
          </Card>

          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Top 3 Winners</p>
              <a href="/leaderboard/overlay/top3" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/top3</span>
            </CardContent>
          </Card>

          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Stream Ending</p>
              <a href="/leaderboard/overlay/stream-ending" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/stream-ending</span>
            </CardContent>
          </Card>

          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Match Winner (WWCD)</p>
              <a href="/leaderboard/overlay/winner" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/winner</span>
            </CardContent>
          </Card>

          <Card className="bg-zinc-950/50 border-zinc-800 hover:border-brand/50 transition-colors">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <p className="font-bold text-brand mb-2">Top 4 Winners + Prizes</p>
              <a href="/leaderboard/overlay/top4" target="_blank" className="text-xs text-zinc-300 hover:text-white bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-700 w-full mb-2">
                Open in Browser
              </a>
              <span className="text-[10px] text-zinc-500 font-mono select-all">/leaderboard/overlay/top4</span>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
