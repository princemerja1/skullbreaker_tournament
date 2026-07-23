import { createServiceClient } from "@/lib/supabase/server";
import { VerifyDashboard } from "./verify-dashboard";

export default async function AdminVerifyPage() {
  const supabase = createServiceClient();

  // Fetch teams with fallback if verified_by column is missing from DB
  let teamsRes: any = await supabase
    .from("tournament_teams")
    .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id, verified_by")
    .order("created_at", { ascending: false });

  if (teamsRes.error && teamsRes.error.message?.includes("verified_by")) {
    teamsRes = await supabase
      .from("tournament_teams")
      .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id")
      .order("created_at", { ascending: false });
  }

  const [{ data: tournaments }, { data: players }] = await Promise.all([
    supabase
      .from("tournaments")
      .select("id, name, game, slug")
      .order("created_at", { ascending: false }),
    supabase
      .from("tournament_players")
      .select("id, tournament_team_id, player_name, is_substitute"),
  ]);

  const teams = teamsRes.data || [];

  // Attach tournament info to each team
  const tournamentMap = new Map((tournaments || []).map(t => [t.id, t]));
  const teamsWithTournament = (teams || []).map((team: any) => ({
    ...team,
    tournament: tournamentMap.get(team.tournament_id) || null,
  }));

  // Group players by team
  const playersByTeam: Record<string, NonNullable<typeof players>> = {};
  for (const p of players || []) {
    if (!playersByTeam[p.tournament_team_id]) playersByTeam[p.tournament_team_id] = [];
    playersByTeam[p.tournament_team_id]!.push(p);
  }

  return (
    <div className="p-6 md:p-10">
      <VerifyDashboard
        tournaments={tournaments || []}
        teams={teamsWithTournament}
        playersByTeam={playersByTeam}
      />
    </div>
  );
}
