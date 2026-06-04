import Link from "next/link";
import Image from "next/image";
import { Trophy, Users, Calendar, IndianRupee } from "lucide-react";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountdownTimer } from "@/components/home/countdown-timer";
import {
  getSettings,
  getConfirmedTeamCount,
  hasAvailableSlots,
} from "@/lib/tournament";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const prizes = [
  { place: "1st", amount: "₹200" },
  { place: "2nd", amount: "₹100" },
  { place: "3rd", amount: "₹50" },
  { place: "4th", amount: "Free slot in next tournament" },
];

export default async function HomePage() {
  const [settings, registered] = await Promise.all([
    getSettings(),
    getConfirmedTeamCount(),
  ]);
  const slotsLeft = Math.max(0, settings.max_teams - registered);
  const open = registered < settings.max_teams && settings.tournament_status === "open";


  return (
    <div className="hero-gradient grid-pattern">
      <section className="relative overflow-hidden border-b border-red-950/40">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.12),transparent_70%)]" />
        {settings.banner_url && (
          <div className="absolute inset-0 opacity-15">
            <Image
              src={settings.banner_url}
              alt="Tournament banner"
              fill
              className="object-cover"
              priority
            />
          </div>
        )}
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-20">
          <div className="mb-8 flex justify-center sm:justify-start">
            <SkullbreakerLogo
              href={null}
              showWordmark
              imageClassName="h-24 w-auto sm:h-32 drop-shadow-[0_0_28px_rgba(220,38,38,0.45)]"
              priority
            />
          </div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-silver">
            Battlegrounds Mobile India
          </p>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl">
            {settings.tournament_name}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-zinc-400">
            Squad tournament — {settings.max_teams} teams, {formatCurrency(settings.entry_fee)} entry.
            Register now and compete for prizes.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={open ? "/register" : "#"}>
              <Button size="lg" disabled={!open}>
                {open ? "Register Your Team" : "Registration Full"}
              </Button>
            </Link>
            <Link href="/teams">
              <Button variant="outline" size="lg">
                View Teams
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-zinc-300">
                <Users className="h-5 w-5 text-brand" />
                Registered Teams
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-white">
                {registered} / {settings.max_teams}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-zinc-300">
                <Trophy className="h-5 w-5 text-brand" />
                Slots Left
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-brand">{slotsLeft}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-zinc-300">
                <IndianRupee className="h-5 w-5 text-brand" />
                Entry Fee
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-white">{formatCurrency(settings.entry_fee)}</p>
              <p className="text-sm text-zinc-500">per team</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base text-zinc-300">
                <Calendar className="h-5 w-5 text-brand" />
                Tournament Date
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold text-white">
                {new Date(settings.tournament_date).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-center text-2xl font-bold text-brand">Tournament Starts In</h2>
        <div className="mx-auto max-w-lg">
          <CountdownTimer targetDate={settings.tournament_date} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold text-white">Prize Pool</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {prizes.map((p) => (
            <Card key={p.place} className="border-brand/25">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-zinc-500">{p.place} Place</p>
                <p className="mt-1 text-xl font-bold text-brand">{p.amount}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 pb-20">
        <h2 className="mb-4 text-2xl font-bold text-white">Quick Rules</h2>
        <ul className="list-inside list-disc space-y-2 text-zinc-400">
          <li>Squad only — 4 main players (+ optional substitute)</li>
          <li>One player cannot join multiple teams</li>
          <li>Organizers&apos; decision is final</li>
          <li>No refunds after registration closes</li>
        </ul>
        <Link href="/rules" className="mt-4 inline-block">
          <Button variant="ghost">Read full rules →</Button>
        </Link>
      </section>
    </div>
  );
}
