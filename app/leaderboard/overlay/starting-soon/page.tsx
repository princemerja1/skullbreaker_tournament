import { getLeaderboard, getSettings } from "@/lib/tournament";
import { StartingSoonOverlayView } from "@/components/leaderboard/starting-soon-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function StartingSoonOverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return <StartingSoonOverlayView entries={entries} settings={settings} />;
}
