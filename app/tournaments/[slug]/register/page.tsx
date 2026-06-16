import { notFound } from "next/navigation";
import { RegisterWrapper } from "@/components/register/register-wrapper";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function TournamentRegistrationPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  const supabase = await createClient();

  const { data: tournament, error } = await supabase
    .from("tournaments")
    .select("id, name, status, entry_fee, max_teams")
    .eq("slug", slug)
    .single();

  if (error || !tournament) {
    notFound();
  }

  const { count: registeredCount } = await supabase
    .from("tournament_teams")
    .select("id", { count: "exact", head: true })
    .eq("tournament_id", tournament.id)
    .eq("payment_status", "verified");

  const registered = registeredCount || 0;
  const slotsAvailable = registered < tournament.max_teams && tournament.status === "registration";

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
        />
      </div>
    </div>
  );
}
