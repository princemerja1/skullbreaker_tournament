import { getSettings, getLeaderboard } from "@/lib/tournament";
import { Top3OverlayView } from "@/components/leaderboard/top3-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function Top3OverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return <Top3OverlayView entries={entries} settings={settings} />;
}
