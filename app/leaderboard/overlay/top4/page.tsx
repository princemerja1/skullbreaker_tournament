import { getSettings, getLeaderboard } from "@/lib/tournament";
import { Top4OverlayView } from "@/components/leaderboard/top4-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function Top4OverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return <Top4OverlayView entries={entries} settings={settings} />;
}
