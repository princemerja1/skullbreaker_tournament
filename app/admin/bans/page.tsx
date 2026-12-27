import { createServiceClient } from "@/lib/supabase/server";
import { isSpouralTournament } from "@/lib/tournament-scope";
import { BanManagementClient, type TournamentDisqualificationRecord } from "./ban-management-client";
import type { BannedEntity } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminBansPage() {
  const supabase = createServiceClient();

  const [bansRes, dqTeamsRes, dqPlayersRes] = await Promise.all([
    supabase
      .from("banned_entities")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("tournament_teams")
      .select("id, team_name, whatsapp, user_id, is_disqualified, disqualification_reason, disqualified_at, tournament_id, tournaments(name, slug, point_system)")
      .eq("is_disqualified", true)
      .order("disqualified_at", { ascending: false }),
    supabase
      .from("tournament_players")
      .select("id, player_name, is_disqualified, disqualification_reason, disqualified_at, tournament_team_id, tournament_teams(team_name, tournament_id, tournaments(name, slug, point_system))")
      .eq("is_disqualified", true)
      .order("disqualified_at", { ascending: false }),
  ]);

  const formattedBans: BannedEntity[] = (bansRes.data || []).map((b: any) => ({
    id: b.id,
    entity_type: b.entity_type,
    entity_value: b.entity_value,
    game: b.game,
    reason: b.reason,
    evidence_url: b.evidence_url,
    ban_type: b.ban_type,
    expires_at: b.expires_at,
    banned_by: b.banned_by,
    is_active: b.is_active,
    created_at: b.created_at,
    updated_at: b.updated_at,
  }));

  const dqRecords: TournamentDisqualificationRecord[] = [];

  (dqTeamsRes.data || []).forEach((t: any) => {
    if (!isSpouralTournament(t.tournaments)) return;
    dqRecords.push({
      id: t.id,
      type: "team",
      targetName: t.team_name,
      contact: t.whatsapp || t.user_id || "N/A",
      tournamentId: t.tournament_id,
      tournamentName: (t.tournaments as any)?.name || "Tournament",
      reason: t.disqualification_reason || "Violation of rules / Anti-cheat",
      disqualifiedAt: t.disqualified_at || null,
    });
  });

  (dqPlayersRes.data || []).forEach((p: any) => {
    if (!isSpouralTournament((p.tournament_teams as any)?.tournaments)) return;
    dqRecords.push({
      id: p.id,
      type: "player",
      targetName: p.player_name,
      contact: (p.tournament_teams as any)?.team_name || "N/A",
      tournamentId: (p.tournament_teams as any)?.tournament_id,
      tournamentName: ((p.tournament_teams as any)?.tournaments as any)?.name || "Tournament",
      reason: p.disqualification_reason || "Individual misconduct / Strike",
      disqualifiedAt: p.disqualified_at || null,
    });
  });

  return (
    <div className="p-6 md:p-10 font-sans">
      <BanManagementClient initialBans={formattedBans} initialDqRecords={dqRecords} />
    </div>
  );
}
