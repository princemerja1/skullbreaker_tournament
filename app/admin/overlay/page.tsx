import { createClient } from "@/lib/supabase/server";
import { AdminOverlayController } from "./admin-overlay-controller";

export const dynamic = "force-dynamic";

export default async function AdminOverlayPage() {
  const supabase = await createClient();

  const { data: tournaments, error } = await supabase
    .from("tournaments")
    .select(`
      id, 
      name, 
      slug, 
      status, 
      game, 
      point_system, 
      is_multiple_days,
      tournament_teams ( 
        id, 
        team_name, 
        logo_url, 
        payment_status, 
        tournament_players ( 
          id, 
          player_name, 
          is_substitute 
        ) 
      ),
      tournament_matches ( id, round_name, map_name, match_day, created_at )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching tournaments for overlay admin:", error);
  }

  return (
    <div className="p-6 md:p-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Stream Overlay Control</h1>
        <p className="text-zinc-400 font-sans mt-2">
          Manage live broadcast OBS overlays, update active rounds in real-time, and copy source URLs.
        </p>
      </div>

      <AdminOverlayController initialTournaments={tournaments || []} />
    </div>
  );
}
