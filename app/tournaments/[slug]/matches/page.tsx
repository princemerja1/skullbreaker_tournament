import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft } from "lucide-react";
import { isAdminTournamentAccessAllowed } from "@/lib/admin-tournament-guard";
import { MatchesScheduleView } from "./matches-schedule-view";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    return { title: "Matches Not Found | SkullBreaker Esports" };
  }

  const supabase = await createClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, game, banner_url")
    .eq("slug", slug)
    .single();
  
  if (!tournament) return { title: "Matches Not Found | SkullBreaker Esports" };
  
  const title = `${tournament.name} (${tournament.game}) Matches & Schedules | SkullBreaker Esports`;
  const description = `View custom room schedules, match map rotations, status updates, and schedules for ${tournament.name} on SkullBreaker Esports.`;
  let banner = tournament.banner_url || "https://www.skullbreaker.in/SkullBreaker.webp";
  if (banner && !banner.startsWith("http://") && !banner.startsWith("https://")) {
    banner = `https://www.skullbreaker.in${banner.startsWith("/") ? "" : "/"}${banner}`;
  }
  
  const keywords = [
    // Matches variations
    `${tournament.name} matches`,
    `${tournament.name} schedule`,
    `${tournament.name} fixtures`,
    `${tournament.name} room id`,
    `${tournament.name} room password`,
    `${tournament.name} map rotation`,
    `${tournament.name} timings`,
    `${tournament.name} custom rooms`,
    
    // Game and general
    tournament.game,
    `${tournament.game} matches`,
    `${tournament.game} scrims schedule`,
    `${tournament.game} custom match room`,
    "esports match timings",
    "live custom matches",
    "SkullBreaker custom rooms",
    "SkullBreaker",
    "Skullbreaker Esports",
    `SkullBreaker ${tournament.name} matches`
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `https://www.skullbreaker.in/tournaments/${slug}/matches`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.skullbreaker.in/tournaments/${slug}/matches`,
      siteName: "SkullBreaker Esports",
      images: [
        {
          url: banner,
          secureUrl: banner,
          width: 1200,
          height: 675,
          alt: `${tournament.name} Matches Poster`,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [banner],
    },
  };
}

export const dynamic = "force-dynamic";

export default async function TournamentMatchesPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    notFound();
  }

  const supabase = await createClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, is_multiple_days")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    notFound();
  }

  const [
    { data: matches },
    { data: stages }
  ] = await Promise.all([
    supabase
      .from("tournament_matches")
      .select("id, round_name, map_name, status, scheduled_time, match_day, stage_id, stage_group_id")
      .eq("tournament_id", tournament.id)
      .order("match_day", { ascending: true })
      .order("scheduled_time", { ascending: true }),
    supabase
      .from("tournament_stages")
      .select(`
        id,
        stage_order,
        stage_name,
        stage_groups (
          id,
          group_name
        )
      `)
      .eq("tournament_id", tournament.id)
      .order("stage_order", { ascending: true })
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 pt-24 relative overflow-hidden min-h-screen">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="mb-6 relative z-10 animate-fade-in-up">
        <Link href={`/tournaments/${slug}`} className="inline-flex items-center text-zinc-400 hover:text-brand transition-colors text-sm font-bold uppercase tracking-wider font-sans">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to {tournament.name}
        </Link>
      </div>

      <div className="mb-10 text-center relative z-10 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none">
          Match <span className="text-brand">Schedule</span>
        </h1>
        <p className="mt-4 text-zinc-400 max-w-xl mx-auto text-sm font-sans">
          Official match timings and status for {tournament.name}.
        </p>
      </div>

      <div className="relative z-10 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
        <MatchesScheduleView
          tournament={tournament}
          matches={matches || []}
          stages={stages || []}
        />
      </div>
    </div>
  );
}

