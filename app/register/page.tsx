import { RegistrationForm } from "@/components/register/registration-form";
import { getSettings, getConfirmedTeamCount } from "@/lib/tournament";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const [settings, registered] = await Promise.all([
    getSettings(),
    getConfirmedTeamCount(),
  ]);
  const slotsAvailable = registered < settings.max_teams && settings.tournament_status === "open";


  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-brand">Team Registration</h1>
        <p className="mt-2 text-zinc-400">
          {settings.tournament_name} — Secure your slot with online payment
        </p>
        {!slotsAvailable && (
          <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-red-300">
            All slots are filled or registration is closed.
          </p>
        )}
      </div>
      <RegistrationForm
        entryFee={settings.entry_fee}
        tournamentName={settings.tournament_name}
        slotsAvailable={slotsAvailable}
      />
    </div>
  );
}
