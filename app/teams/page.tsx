import { TeamCard } from "@/components/teams/team-card";
import { getPublicTeams, getSettings } from "@/lib/tournament";

export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const [teams, settings] = await Promise.all([
    getPublicTeams(),
    getSettings(),
  ]);


  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-brand">Registered Teams</h1>
        <p className="mt-2 text-zinc-400">
          {teams.length} confirmed teams — {settings.tournament_name}
        </p>
      </div>
      {teams.length === 0 ? (
        <p className="text-center text-zinc-500">No teams registered yet. Be the first!</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
          {teams.map((team) => (
            <TeamCard key={team.id} teamName={team.team_name} logoUrl={team.logo_url} />
          ))}
        </div>
      )}
    </div>
  );
}
