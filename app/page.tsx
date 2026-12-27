import Link from "next/link";
import Image from "next/image";
import nextDynamic from "next/dynamic";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { getCachedContentBySlug, getCachedTournamentsWithOrgs, getCachedVerifiedTeams, getCachedMatches, getCachedTournamentResults } from "@/lib/cached-queries";
import { LivePointTableSection } from "@/components/home/live-point-table-section";
import { branding } from "@/config/branding";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `${branding.appName} • Official Campus Esports Championship`,
  description: branding.description,
  alternates: {
    canonical: branding.urls.appUrl,
  },
  openGraph: {
    title: `${branding.appName} • Official Campus Esports Championship`,
    description: branding.description,
    url: branding.urls.appUrl,
    siteName: branding.appName,
    images: [{ url: branding.assets.logoUrl, width: 1200, height: 630, alt: branding.appName }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${branding.appName} • Official Campus Esports Championship`,
    description: branding.description,
    images: [branding.assets.logoUrl],
  },
};

export const revalidate = 60;

function getYoutubeVideoId(url: string) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

// Dynamic Imports of below-the-fold components
const LiveActionSection = nextDynamic(() => import("@/components/home/live-action-section").then(mod => mod.LiveActionSection), {
  loading: () => <div className="h-[400px] animate-pulse bg-zinc-950/20" />,
  ssr: true,
});

export default async function BrandHomePage() {
  const [
    liveStreamContent,
    liveStreamActiveContent,
    heroVideoContent,
    tournaments,
  ] = await Promise.all([
    getCachedContentBySlug("home-live-stream"),
    getCachedContentBySlug("home-live-stream-active"),
    getCachedContentBySlug("home-hero-video"),
    getCachedTournamentsWithOrgs(),
  ]);

  const liveVideoId = getYoutubeVideoId(liveStreamContent?.content || "");
  const isLiveActive = liveStreamActiveContent?.content === "true";
  const heroVideoLink = heroVideoContent?.content || null;

  const activeTournament = tournaments[0] || null;
  const pointTableHref = activeTournament
    ? `/tournaments/${activeTournament.slug}/leaderboard`
    : "/tournaments";

  let activeMatch: any = null;
  let liveTeams: any[] = [];
  let liveMatches: any[] = [];
  let liveResults: any[] = [];

  if (activeTournament) {
    const [teamsData, matchesData, resultsData] = await Promise.all([
      getCachedVerifiedTeams(activeTournament.id),
      getCachedMatches(activeTournament.id),
      getCachedTournamentResults(activeTournament.id),
    ]);
    liveTeams = teamsData || [];
    liveMatches = matchesData || [];
    liveResults = resultsData?.teamResults || [];
    activeMatch = liveMatches.find((m: any) => m.status === "active") || null;
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center overflow-hidden border-b border-zinc-900/50">
        {heroVideoLink ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          >
            <source src={heroVideoLink} type="video/mp4" />
          </video>
        ) : (
          <Image
            src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop"
            alt={`${branding.appName} Background`}
            fill
            unoptimized
            priority
            fetchPriority="high"
            className="object-cover opacity-30 mix-blend-luminosity"
            sizes="100vw"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
        <div className="absolute inset-0 hero-gradient"></div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto flex flex-col items-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand tracking-widest uppercase mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
            </span>
            {branding.universityName} Official Esports Festival
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-bold uppercase tracking-wider text-white drop-shadow-2xl leading-[0.9] mb-6">
            CHARUSAT <span className="text-brand">{branding.eventName}</span>
          </h1>

          <p className="text-lg md:text-xl text-zinc-400 font-sans max-w-2xl mx-auto mb-10">
            Inter-institute rivalries. High-stakes brackets. Welcome to the official {branding.eventName} Esports Championship at {branding.universityName}.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link href={pointTableHref}>
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-heading tracking-widest uppercase bg-brand hover:bg-brand-hover text-white rounded-none border-b-4 border-brand-muted active:border-b-0 active:mt-1 transition-all">
                Point Table
              </Button>
            </Link>
            <Link href="/tournaments">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-heading tracking-widest uppercase bg-transparent border-zinc-700 text-white hover:bg-zinc-900 rounded-none hover:border-brand transition-all">
                View Tournament
              </Button>
            </Link>
            <Link href="/rules">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-heading tracking-widest uppercase bg-transparent border-zinc-700 text-white hover:bg-zinc-900 rounded-none hover:border-brand transition-all">
                Official Rulebook
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Live Point Table (only shown when a match is currently ongoing) */}
      {activeTournament && activeMatch && (
        <LivePointTableSection
          tournamentId={activeTournament.id}
          tournamentSlug={activeTournament.slug}
          tournamentName={activeTournament.name}
          pointSystem={activeTournament.point_system}
          initialActiveMatch={activeMatch}
          initialTeams={liveTeams}
          initialMatches={liveMatches}
          initialMatchResults={liveResults}
        />
      )}

      {/* Defer below-the-fold sections with Suspense */}
      {liveVideoId && (
        <Suspense fallback={<div className="h-[400px] animate-pulse bg-zinc-950/20" />}>
          <LiveActionSection
            liveVideoId={liveVideoId}
            isLiveActive={isLiveActive}
            liveStreamUrl={liveStreamContent?.content || ""}
          />
        </Suspense>
      )}
    </div>
  );
}
