import { TournamentFinanceCard } from "./tournament-finance-card";
import { TournamentGameplayCard, type TeamGameplayStat, type PlayerGameplayStat } from "./tournament-gameplay-card";
import { TournamentExportTools } from "./tournament-export-tools";

interface TournamentAnalyticsTabProps {
  tournament: {
    id: string;
    name: string;
    slug: string;
    game: string;
    entry_fee: number;
    prize_pool: string | null;
    cost_of_organising?: number | null;
    max_teams: number;
  };
  teams: any[];
  players: any[];
  matches: any[];
  matchResults: any[];
  matchPlayerResults: any[];
}

export function TournamentAnalyticsTab({
  tournament,
  teams,
  players,
  matches,
  matchResults,
  matchPlayerResults,
}: TournamentAnalyticsTabProps) {
  const verifiedTeams = teams.filter((t) => t.payment_status === "verified");
  const pendingTeams = teams.filter((t) => t.payment_status === "pending");
  const rejectedTeams = teams.filter((t) => t.payment_status === "rejected");
  const dqTeams = teams.filter((t) => t.is_disqualified);

  const completedMatches = matches.filter((m) => m.status === "completed");

  // Aggregate Team Gameplay Stats from matchResults
  const teamMap = new Map<string, string>(teams.map((t) => [t.id, t.team_name]));
  const teamStatsMap = new Map<string, TeamGameplayStat>();

  let totalTournamentKills = 0;

  matchResults.forEach((mr) => {
    const tName = teamMap.get(mr.team_id) || "Unknown Team";
    const cur = teamStatsMap.get(mr.team_id) || {
      teamId: mr.team_id,
      teamName: tName,
      totalKills: 0,
      totalPoints: 0,
      matchesPlayed: 0,
      avgPlacement: 0,
      wwcdCount: 0,
    };

    cur.totalKills += mr.kills || 0;
    cur.totalPoints += mr.points || 0;
    cur.matchesPlayed += 1;
    if (mr.placement === 1) cur.wwcdCount += 1;
    totalTournamentKills += mr.kills || 0;

    teamStatsMap.set(mr.team_id, cur);
  });

  const teamStats = Array.from(teamStatsMap.values());

  // Aggregate Player Gameplay Stats from matchPlayerResults
  const playerMap = new Map<string, { name: string; teamId: string }>(
    players.map((p) => [p.id, { name: p.player_name, teamId: p.tournament_team_id }])
  );
  const playerStatsMap = new Map<string, PlayerGameplayStat>();

  matchPlayerResults.forEach((mpr) => {
    const pInfo = playerMap.get(mpr.player_id);
    const pName = pInfo?.name || "Unknown Player";
    const tName = pInfo ? teamMap.get(pInfo.teamId) || "Squad" : "Squad";

    const cur = playerStatsMap.get(mpr.player_id) || {
      playerId: mpr.player_id,
      playerName: pName,
      teamName: tName,
      totalKills: 0,
      damage: 0,
    };

    cur.totalKills += mpr.kills || 0;
    cur.damage += mpr.damage || 0;

    playerStatsMap.set(mpr.player_id, cur);
  });

  const playerStats = Array.from(playerStatsMap.values());

  return (
    <div className="space-y-8 font-sans">
      {/* 1. Slot Capacity & Financial Margins */}
      <TournamentFinanceCard
        entryFee={tournament.entry_fee || 0}
        prizePool={tournament.prize_pool}
        costOfOrganising={tournament.cost_of_organising}
        maxTeams={tournament.max_teams || 64}
        verifiedCount={verifiedTeams.length}
        pendingCount={pendingTeams.length}
        rejectedCount={rejectedTeams.length}
        disqualifiedCount={dqTeams.length}
        totalPlayersCount={players.length}
      />

      {/* 2. Gameplay Combat & Fragger Intelligence */}
      <TournamentGameplayCard
        totalMatches={matches.length}
        completedMatchesCount={completedMatches.length}
        totalKills={totalTournamentKills}
        teamStats={teamStats}
        playerStats={playerStats}
      />

      {/* 3. Export & Summary Tools */}
      <TournamentExportTools
        tournamentName={tournament.name}
        tournamentSlug={tournament.slug}
        verifiedTeams={verifiedTeams}
        players={players}
        teamStats={teamStats}
        prizePool={tournament.prize_pool}
      />
    </div>
  );
}
