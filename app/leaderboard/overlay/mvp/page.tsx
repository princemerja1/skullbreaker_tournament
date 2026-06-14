import { getSettings, getAllPlayersStats } from "@/lib/tournament";
import { MVPOverlayView } from "@/components/leaderboard/mvp-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function MVPOverlayPage() {
  const [players, settings] = await Promise.all([
    getAllPlayersStats(),
    getSettings(),
  ]);

  return <MVPOverlayView players={players} settings={settings} />;
}
