import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { VerifyDashboard } from "@/app/admin/verify/verify-dashboard";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgVerifyPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);
  
  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const org = adminCtx.org;
  const supabase = createServiceClient();

  // 1. Fetch ONLY tournaments belonging to THIS organization
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, game, slug")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  const orgTournaments = tournaments || [];
  const orgTournamentIds = orgTournaments.map(t => t.id);

  let teams: any[] = [];
  let players: any[] = [];

  if (orgTournamentIds.length > 0) {
    const [teamsRes, playersRes] = await Promise.all([
      supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id, verified_by, has_free_slot, free_slot_discount, net_fee, free_slot_source_tournament_id")
        .in("tournament_id", orgTournamentIds)
        .order("created_at", { ascending: false }),
      supabase
        .from("tournament_players")
        .select("id, tournament_team_id, player_name, is_substitute")
    ]);

    if (teamsRes.error) {
      const fallbackRes = await supabase
        .from("tournament_teams")
        .select("id, team_name, captain_name, whatsapp, payment_status, payment_screenshot_url, registration_id, room_slot, logo_url, created_at, tournament_id, transaction_id")
        .in("tournament_id", orgTournamentIds)
        .order("created_at", { ascending: false });
      teams = fallbackRes.data || [];
    } else {
      teams = teamsRes.data || [];
    }

    players = playersRes.data || [];
  }

  // Attach tournament info to each team
  const tournamentMap = new Map(orgTournaments.map(t => [t.id, t]));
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold uppercase tracking-widest text-white">
          {org.name} Payment Verification
        </h1>
        <p className="text-xs text-zinc-400 font-sans mt-1">
          Review and verify payment submissions strictly for <span className="font-bold text-white">{org.name}</span> tournaments.
        </p>
      </div>

      <VerifyDashboard
        tournaments={orgTournaments}
        teams={teamsWithTournament}
        playersByTeam={playersByTeam}
      />
    </div>
  );
}
