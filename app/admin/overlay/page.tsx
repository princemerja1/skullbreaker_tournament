import { createServiceClient } from "@/lib/supabase/server";
import { filterSpouralTournaments } from "@/lib/tournament-scope";
import { AdminOverlayController } from "./admin-overlay-controller";

export const dynamic = "force-dynamic";

export default async function AdminOverlayPage() {
  const supabase = createServiceClient();

  // 1. Fetch SPOURAL'27 tournament only
  const { data: tournaments, error: tourneyError } = await supabase
    .from("tournaments")
    .select(`
      id, name, slug, status, game, point_system, is_multiple_days, org_id,
      organizations ( id, name, slug )
    `)
    .order("created_at", { ascending: false });

  if (tourneyError) {
    console.error("Error fetching tournaments for overlay admin:", tourneyError.message || tourneyError);
  }

  const sbTournaments = filterSpouralTournaments(tournaments || []);
  const tournamentIds = sbTournaments.map(t => t.id);

  let teams: any[] = [];
  let players: any[] = [];
  let matches: any[] = [];

  if (tournamentIds.length > 0) {
    const [teamsRes, matchesRes] = await Promise.all([
      supabase
        .from("tournament_teams")
        .select("id, team_name, logo_url, payment_status, tournament_id")
        .in("tournament_id", tournamentIds),
      supabase
        .from("tournament_matches")
        .select("id, round_name, map_name, match_day, created_at, tournament_id")
        .in("tournament_id", tournamentIds)
        .order("created_at", { ascending: false })
    ]);

    teams = teamsRes.data || [];
    matches = matchesRes.data || [];

    const teamIds = teams.map(t => t.id);
    if (teamIds.length > 0) {
      const { data: playersData } = await supabase
        .from("tournament_players")
        .select("id, tournament_team_id, player_name, is_substitute")
        .in("tournament_team_id", teamIds);
      players = playersData || [];
    }
  }

  // Assemble nested structure for AdminOverlayController
  const playersByTeam = new Map<string, any[]>();
  for (const p of players) {
    if (!playersByTeam.has(p.tournament_team_id)) playersByTeam.set(p.tournament_team_id, []);
    playersByTeam.get(p.tournament_team_id)!.push(p);
  }

  const teamsByTournament = new Map<string, any[]>();
  for (const t of teams) {
    const teamWithPlayers = {
      ...t,
      tournament_players: playersByTeam.get(t.id) || []
    };
    if (!teamsByTournament.has(t.tournament_id)) teamsByTournament.set(t.tournament_id, []);
    teamsByTournament.get(t.tournament_id)!.push(teamWithPlayers);
  }

  const matchesByTournament = new Map<string, any[]>();
  for (const m of matches) {
    if (!matchesByTournament.has(m.tournament_id)) matchesByTournament.set(m.tournament_id, []);
    matchesByTournament.get(m.tournament_id)!.push(m);
  }

  const structuredTournaments = sbTournaments.map(t => ({
    ...t,
    tournament_teams: teamsByTournament.get(t.id) || [],
    tournament_matches: matchesByTournament.get(t.id) || []
  }));

  return (
    <div className="p-6 md:p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Stream Overlay Control</h1>
        <p className="text-zinc-400 font-sans mt-2">
          Manage live broadcast OBS overlays, update active rounds in real-time, and copy source URLs.
        </p>
      </div>

      <AdminOverlayController initialTournaments={structuredTournaments} />
    </div>
  );
}
