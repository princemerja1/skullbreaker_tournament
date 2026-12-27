import { notFound } from "next/navigation";
import { RegisterWrapper } from "@/components/register/register-wrapper";
import { createClient } from "@/lib/supabase/server";
import { getCachedTournamentBySlug, getCachedVerifiedTeams } from "@/lib/cached-queries";
import { isAdminTournamentAccessAllowed } from "@/lib/admin-tournament-guard";
import { isSpouralTournament } from "@/lib/tournament-scope";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    return { title: "Register - Tournament Not Found | CHARUSAT SPOURAL Esports" };
  }

  const supabase = await createClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, slug, game, banner_url, entry_fee, prize_pool, point_system")
    .eq("slug", slug)
    .single();
  
  if (!tournament || !isSpouralTournament(tournament)) return { title: "Register - Tournament Not Found | CHARUSAT SPOURAL Esports" };
  
  const title = `Register for ${tournament.name} (${tournament.game}) | CHARUSAT SPOURAL Esports`;
  const description = `Secure your squad's slot for the ${tournament.name} tournament. Entry Fee: ₹${tournament.entry_fee}. Prize Pool: ${tournament.prize_pool || "N/A"}. Register now!`;
  let banner = tournament.banner_url || "/logos/charusat-logo.svg";
  if (banner && !banner.startsWith("http://") && !banner.startsWith("https://")) {
    banner = `https://www.charusat.ac.in${banner.startsWith("/") ? "" : "/"}${banner}`;
  }
  
  const keywords = [
    // Registration variations
    `${tournament.name} register`,
    `${tournament.name} sign up`,
    `${tournament.name} team registration`,
    `${tournament.name} squad entry`,
    `${tournament.name} slot booking`,
    `${tournament.name} entry fee`,
    `${tournament.name} prize pool signup`,
    `how to register for ${tournament.name}`,
    
    // Game and general
    tournament.game,
    `${tournament.game} registration`,
    `${tournament.game} tournament sign up`,
    `${tournament.game} register squad`,
    "register gaming team",
    "esports team slot booking",
    "CHARUSAT SPOURAL registration portal",
    "CHARUSAT SPOURAL",
    "CHARUSAT SPOURAL Esports",
    `CHARUSAT SPOURAL ${tournament.name} register`
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `https://www.charusat.ac.in/tournaments/${slug}/register`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.charusat.ac.in/tournaments/${slug}/register`,
      siteName: "CHARUSAT SPOURAL Esports",
      images: [
        {
          url: banner,
          secureUrl: banner,
          width: 1200,
          height: 675,
          alt: `Register for ${tournament.name}`,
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

export default async function TournamentRegistrationPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  if (!(await isAdminTournamentAccessAllowed(slug))) {
    notFound();
  }

  const supabase = await createClient();

  // Stage 1 (Parallel): Fetch tournament (cached) and user session in parallel
  const [tournament, authResult] = await Promise.all([
    getCachedTournamentBySlug(slug),
    supabase.auth.getUser()
  ]);

  if (!tournament) {
    notFound();
  }

  const user = authResult.data.user;

  // Stage 2 (Parallel): Fetch admin role (non-cached) and verified teams (cached) in parallel
  const [adminRoleResult, verifiedTeams] = await Promise.all([
    user
      ? supabase.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    getCachedVerifiedTeams(tournament.id)
  ]);

  const isAdmin = !!adminRoleResult?.data;
  const registered = verifiedTeams.length;
  const isUnlimited = tournament.registration_type === "unlimited" || tournament.max_teams === null || (tournament.max_teams ?? 0) <= 0;
  const slotsAvailable = (isUnlimited || registered < tournament.max_teams) && tournament.status === "registration";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 pt-24 min-h-screen">
      <div className="mb-8 text-center animate-fade-in-up">
        <h1 className="text-4xl md:text-5xl font-bold uppercase tracking-wider text-white mb-2">
          Team <span className="text-brand">Registration</span>
        </h1>
        <p className="mt-2 text-zinc-400 font-sans">
          {tournament.name} — Secure your slot with online payment
        </p>
        {!slotsAvailable && (
          <p className="mt-6 rounded-none border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-300 font-bold uppercase tracking-widest text-sm">
            Registration is currently closed or all slots are filled.
          </p>
        )}
      </div>
      <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
        <RegisterWrapper
          tournamentId={tournament.id}
          entryFee={tournament.entry_fee}
          tournamentName={tournament.name}
          slotsAvailable={slotsAvailable}
          isAdmin={isAdmin}
        />
      </div>
    </div>
  );
}
