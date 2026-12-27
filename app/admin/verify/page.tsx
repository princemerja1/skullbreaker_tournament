import { createServiceClient } from "@/lib/supabase/server";
import { filterSpouralTournaments } from "@/lib/tournament-scope";
import { VerifyDashboard } from "./verify-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminVerifyPage() {
  const supabase = createServiceClient();

  // 1. Fetch SPOURAL'27 tournament only
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, game, slug, org_id, point_system, organizations ( id, name, slug )")
    .order("created_at", { ascending: false });

  const sbTournaments = filterSpouralTournaments(tournaments || []);
  const sbTournamentIds = sbTournaments.map(t => t.id);

  let teams: any[] = [];
  let players: any[] = [];

  if (sbTournamentIds.length > 0) {
    const [teamsRes, playersRes] = await Promise.all([
      supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id, verified_by, has_free_slot, free_slot_discount, net_fee, free_slot_source_tournament_id")
        .in("tournament_id", sbTournamentIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("tournament_players")
        .select("id, tournament_team_id, player_name, is_substitute")
    ]);

    if (teamsRes.error) {
      const fallbackRes = await supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id")
        .in("tournament_id", sbTournamentIds)
        .order("created_at", { ascending: false });
      teams = fallbackRes.data || [];
    } else {
      teams = teamsRes.data || [];
    }

    players = playersRes.data || [];
  }

  // Attach tournament info to each team
  const tournamentMap = new Map(sbTournaments.map(t => [t.id, t]));
  const teamsWithTournament = teams.map((team: any) => ({
    ...team,
    tournament: tournamentMap.get(team.tournament_id) || null,
    free_slot_source_tournament_name: team.free_slot_source_tournament_id ? tournamentMap.get(team.free_slot_source_tournament_id)?.name : null,
  }));

  // Group players by team
  const playersByTeam: Record<string, NonNullable<typeof players>> = {};
  for (const p of players) {
    if (!playersByTeam[p.tournament_team_id]) playersByTeam[p.tournament_team_id] = [];
    playersByTeam[p.tournament_team_id]!.push(p);
  }

  return (
    <div className="p-6 md:p-10 font-sans">
      <VerifyDashboard
        tournaments={sbTournaments}
        teams={teamsWithTournament}
        playersByTeam={playersByTeam}
      />
    </div>
  );
}
