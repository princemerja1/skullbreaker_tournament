import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCachedTournamentsWithOrgs } from "@/lib/cached-queries";
import { TournamentFeedClient } from "@/components/tournaments/tournament-feed-client";

export const metadata: Metadata = {
  title: "Spoural27 x Charusat | CHARUSAT SPOURAL Esports",
  description:
    "Official BGMI tournament portal for Spoural27 x Charusat. View match schedules, live point tables, and standings.",
  alternates: {
    canonical: "/tournaments",
  },
};

export const revalidate = 60; // Revalidate every minute

export default async function TournamentsPage() {
  const allTournaments = await getCachedTournamentsWithOrgs();

  // Always hide admin-only tournaments from public listing (admins access via direct URL)
  const tournaments = allTournaments.filter(t => !t.slug?.endsWith("-admin"));

  if (tournaments.length === 1) {
    redirect(`/tournaments/${tournaments[0].slug}`);
  }

  return (
    <div className="min-h-screen pt-20 sm:pt-28 pb-16 sm:pb-24 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 sm:mb-12 animate-fade-in-up">
          <h1 className="text-4xl sm:text-6xl md:text-8xl font-black uppercase tracking-wider text-white mb-2.5 sm:mb-4">
            <span className="text-brand">Tournaments</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl text-sm sm:text-base md:text-lg leading-relaxed">
            Compete in premier esports tournaments hosted by CHARUSAT SPOURAL and our verified partner organizations.
          </p>
        </div>

        <TournamentFeedClient initialTournaments={tournaments as any} />
      </div>
    </div>
  );
}
