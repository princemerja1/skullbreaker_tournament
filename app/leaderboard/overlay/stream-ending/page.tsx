import { getSettings } from "@/lib/tournament";
import { StreamEndingOverlayView } from "@/components/leaderboard/stream-ending-overlay-view";

export const revalidate = 0; // dynamic rendering

export default async function StreamEndingOverlayPage() {
  const settings = await getSettings();

  return <StreamEndingOverlayView settings={settings} />;
}
