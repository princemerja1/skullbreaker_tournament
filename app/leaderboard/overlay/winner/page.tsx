import { getSettings, getLeaderboard } from "@/lib/tournament";
import { WinnerOverlayView } from "@/components/leaderboard/winner-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function WinnerOverlayPage() {
  const [entries, settings] = await Promise.all([
    getLeaderboard(),
    getSettings(),
  ]);

  return <WinnerOverlayView entries={entries} settings={settings} />;
}
