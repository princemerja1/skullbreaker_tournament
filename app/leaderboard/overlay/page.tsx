import { getLeaderboard, getSettings } from "@/lib/tournament";
import { OverlayView } from "@/components/leaderboard/overlay-view";

export const dynamic = "force-dynamic";

export default async function LeaderboardOverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return (
    <main className="min-h-screen w-full select-none overflow-hidden relative">
      <OverlayView entries={entries} settings={settings} />
    </main>
  );
}
