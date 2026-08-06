import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { AdminOverlayController } from "@/app/admin/overlay/admin-overlay-controller";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgAdminOverlayPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);
  const org = adminCtx.org;

  if (!adminCtx.allowed || !org || !(org.features as any)?.obs_overlays) {
    notFound();
  }

  const supabase = createServiceClient();

  // 1. Fetch tournaments belonging ONLY to THIS organization
  const { data: tournaments, error: tourneyError } = await supabase
    .from("tournaments")
    .select("id, name, slug, status, game, point_system, is_multiple_days")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  if (tourneyError) {
    console.error("Error fetching tournaments for org overlay admin:", tourneyError.message || tourneyError);
  }

  const orgTournaments = tournaments || [];
  const tournamentIds = orgTournaments.map(t => t.id);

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

  const structuredTournaments = orgTournaments.map(t => ({
    ...t,
    tournament_teams: teamsByTournament.get(t.id) || [],
    tournament_matches: matchesByTournament.get(t.id) || []
  }));

  return (
    <div className="p-6 md:p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest flex items-center gap-3">
          {org.name} OBS Broadcast Overlays
        </h1>
        <p className="text-zinc-400 font-sans mt-2">
          Manage live stream graphics and active rounds strictly for <span className="font-bold text-white">{org.name}</span> tournaments.
        </p>
      </div>

      <AdminOverlayController initialTournaments={structuredTournaments} isOrgAdmin={true} />
    </div>
  );
}
