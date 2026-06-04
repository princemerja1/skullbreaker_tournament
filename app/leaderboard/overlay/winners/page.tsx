import { getLeaderboard, getSettings } from "@/lib/tournament";
import { WinnersOverlayView } from "@/components/leaderboard/winners-overlay-view";

export const revalidate = 0; // Disable static rendering cache for live streams

export default async function WinnersOverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  // Take the top 4 teams
  const top4Entries = entries.slice(0, 4);

  return <WinnersOverlayView entries={top4Entries} settings={settings} />;
}
