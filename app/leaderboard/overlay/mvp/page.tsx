import { getTopFraggers, getSettings } from "@/lib/tournament";
import { MVPOverlayView } from "@/components/leaderboard/mvp-overlay-view";

export const dynamic = "force-dynamic";

export default async function MVPOverlayPage() {
  const [mvps, settings] = await Promise.all([
    getTopFraggers(),
    getSettings(),
  ]);

  return <MVPOverlayView mvps={mvps} settings={settings} />;
}
