import type { Metadata } from "next";
import { getCachedTournamentsWithOrgs } from "@/lib/cached-queries";
import { TournamentFeedClient } from "@/components/tournaments/tournament-feed-client";

export const metadata: Metadata = {
  title: "Esports Tournaments & Registrations | SkullBreaker Esports",
  description:
    "Register for upcoming high-stakes gaming tournaments, view live match brackets, schedules, and check team leaderboards organized by SkullBreaker (SB) and partner organizations.",
  alternates: {
    canonical: "/tournaments",
  },
};

export const revalidate = 86400; // Revalidate daily (24 hours)

export default async function TournamentsPage() {
  const allTournaments = await getCachedTournamentsWithOrgs();

  // Always hide admin-only tournaments from public listing (admins access via direct URL)
  const tournaments = allTournaments.filter(t => !t.slug?.endsWith("-admin"));

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12 animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            <span className="text-brand">Tournaments</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl text-lg">
            Compete in premier esports tournaments hosted by SkullBreaker and our verified partner organizations.
          </p>
        </div>

        <TournamentFeedClient initialTournaments={tournaments as any} />
      </div>
    </div>
  );
}
