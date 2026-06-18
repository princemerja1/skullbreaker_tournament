import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { OverlayLinks } from "./overlay-links";

export const dynamic = "force-dynamic";

export default async function OverlayIndexPage() {
  const supabase = await createClient();
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, slug, status, tournament_teams(count), tournament_matches(id, round_name)")
    .neq("status", "completed")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-black text-white p-12">
      <h1 className="text-4xl font-bold uppercase tracking-widest text-brand mb-8">OBS Overlay Links</h1>
      <p className="text-zinc-400 mb-12 max-w-2xl">
        Select a tournament below to view its OBS overlays. Copy the URL from the resulting page and paste it into an OBS Browser Source set to 2560x1600.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tournaments?.map(t => (
          <OverlayLinks key={t.id} tournament={t} />
        ))}
      </div>
    </div>
  );
}
