import Link from "next/link";
import Image from "next/image";
import {
  Trophy,
  Users,
  Calendar,
  IndianRupee,
  Target,
  Flame,
  Sparkles,
  ScrollText,
  ArrowRight,
  Map,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CountdownTimer } from "@/components/home/countdown-timer";
import { getSettings, getConfirmedTeamCount } from "@/lib/tournament";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const prizes = [
  {
    place: "1st",
    amount: "₹200",
    badge: "Champion",
    icon: Trophy,
    color: "text-yellow-500 border-yellow-500/30 bg-yellow-500/5",
  },
  {
    place: "2nd",
    amount: "₹100",
    badge: "Runner Up",
    icon: Trophy,
    color: "text-zinc-300 border-zinc-300/30 bg-zinc-300/5",
  },
  {
    place: "3rd",
    amount: "₹50",
    badge: "3rd Place",
    icon: Trophy,
    color: "text-amber-600 border-amber-600/30 bg-amber-600/5",
  },
  {
    place: "4th",
    amount: "Free Entry",
    badge: "Next Tourney",
    icon: Sparkles,
    color: "text-brand border-brand/30 bg-brand/5",
  },
];

const getMapBackground = (mapName: string | null) => {
  if (!mapName) return null;
  const lower = mapName.toLowerCase();
  if (lower.includes("erangel")) return "https://w0.peakpx.com/wallpaper/12/394/HD-wallpaper-battlegrounds-erangel-map-pubg.jpg";
  if (lower.includes("miramar")) return "https://wallpapercave.com/wp/wp3702642.png";
  if (lower.includes("sanhok")) return "https://w0.peakpx.com/wallpaper/453/566/HD-wallpaper-sanhok-pubg-map.jpg";
  if (lower.includes("rondo")) return "https://cdn2.unrealengine.com/pubg-battlegrounds-rondo-map-1-1920x1080-3e95b77f1f14.png";
  return null;
};

export default async function HomePage() {
  const [settings, registered] = await Promise.all([
    getSettings(),
    getConfirmedTeamCount(),
  ]);
  const slotsLeft = Math.max(0, settings.max_teams - registered);
  const open =
    registered < settings.max_teams && settings.tournament_status === "open";
  const progressPercent = Math.min(
    100,
    (registered / settings.max_teams) * 100,
  );

  return (
    <div className="hero-gradient grid-pattern relative min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-900/80 py-16 sm:py-24">
        {settings.banner_url && (
          <div className="absolute inset-0  opacity-15">
            <Image
              src={settings.banner_url}
              alt="Tournament banner"
              fill
              className="object-cover"
              priority
            />
          </div>
        )}

        <div className="relative mx-auto max-w-6xl px-4 flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 text-center lg:text-left">
            <div className="mb-6" />

            <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-4">
              <Flame className="h-3.5 w-3.5 text-brand" />
              BGMI Competitive Arena
            </div>

            <h1 className="text-5xl sm:text-8xl font-teko uppercase tracking-widest text-white leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
              {settings.tournament_name}
            </h1>

            <p className="mt-4 max-w-xl text-sm sm:text-base text-zinc-400 font-sans tracking-wide">
              Gear up for the ultimate squad showdown. Compete with top tier
              teams, climb the leaderboard, and claim the chicken dinner.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 w-full max-w-md px-4 sm:px-0">
              <Link
                href={open ? "/register" : "#"}
                className="w-full sm:w-auto"
              >
                <Button
                  size="lg"
                  className="w-full font-bold px-8 py-6 text-base tracking-wide uppercase hover:scale-[1.02] transition-transform duration-200"
                  disabled={!open}
                >
                  {open ? "Register Your Team" : "Registration Full"}
                </Button>
              </Link>
              <Link href="/teams" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full font-bold px-8 py-6 text-base tracking-wide uppercase border-zinc-800 hover:bg-zinc-900/60 hover:text-white transition-colors duration-200"
                >
                  View Teams
                </Button>
              </Link>
            </div>

            <div className="mt-6 flex items-center justify-center lg:justify-start gap-6 px-4 sm:px-0">
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-mono">Follow Us</p>
              <div className="flex items-center gap-4">
                <a 
                  href="https://www.instagram.com/skullbreakerrv?igsh=Nzk2ZzFueXd3MHF0&utm_source=qr" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-[#E1306C] transition-colors hover:scale-110"
                  title="Instagram"
                >
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
                <a 
                  href="https://youtube.com/@5kullbreaker?si=MD622KmajNgtG-Mb" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-[#FF0000] transition-colors hover:scale-110"
                  title="YouTube"
                >
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                </a>
              </div>
            </div>
          </div>

          <div className="flex-1 max-w-3xl rounded-3xl border border-zinc-900 bg-zinc-950/70 p-4 shadow-2xl lg:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">
                  Live Stream
                </p>
                <h2 className="text-2xl sm:text-3xl font-teko uppercase tracking-wider text-white">
                  {settings.tournament_started ? "Watch Live Now" : "Stream Coming Soon"}
                </h2>
              </div>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs uppercase tracking-[0.3em] font-semibold ${
                settings.tournament_started 
                  ? "bg-red-500/10 text-red-500 border border-red-500/20 animate-pulse" 
                  : "bg-brand/10 text-brand border border-brand/20"
              }`}>
                {settings.tournament_started ? "Live Now" : "Upcoming"}
              </span>
            </div>

            <a 
              href="https://youtube.com/live/GTE5d7Vldbo?feature=share" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="group relative block overflow-hidden rounded-2xl border border-zinc-800/80 aspect-video w-full bg-black shadow-lg hover:border-brand/40 transition-all duration-300 animate-in fade-in duration-500"
            >
              {/* YouTube Live Stream Thumbnail Image Background */}
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: "url('https://img.youtube.com/vi/GTE5d7Vldbo/maxresdefault.jpg')" }}
              />
              
              {/* Overlay with neon green/dark tones */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10 group-hover:via-black/20 transition-all duration-300" />
              
              {/* Custom Esports-themed Play Button overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <div className={`h-16 w-16 rounded-full text-white flex items-center justify-center shadow-lg transition-all duration-300 transform group-hover:scale-110 ${
                  settings.tournament_started 
                    ? "bg-red-600 shadow-red-600/30 group-hover:bg-brand group-hover:text-black group-hover:shadow-brand/20" 
                    : "bg-zinc-700 shadow-zinc-800/30 group-hover:bg-brand group-hover:text-black group-hover:shadow-brand/20"
                }`}>
                  <Play className="h-7 w-7 fill-current ml-1" />
                </div>
                <span className="text-xs uppercase tracking-[0.25em] text-zinc-300 font-bold font-mono bg-black/75 px-4 py-1.5 rounded-full border border-zinc-800 backdrop-blur-sm group-hover:text-white group-hover:border-brand/40 transition-colors duration-300 flex items-center gap-1.5">
                  <svg className="h-4 w-4 fill-current text-red-500 group-hover:text-black transition-colors" viewBox="0 0 24 24">
                    <path d="M23.498 6.163c-.272-1.022-1.074-1.824-2.096-2.097C19.558 3.5 12 3.5 12 3.5s-7.558 0-9.402.566C.756 4.34.054 5.14.004 6.163c-.566 3.754-.566 7.74-.566 7.74s0 3.985.566 7.74c.272 1.023 1.074 1.824 2.096 2.097 1.844.566 9.402.566 9.402.566s7.558 0 9.402-.566c1.022-.273 1.824-1.074 2.097-2.097.566-3.755.566-7.74.566-7.74s0-3.986-.566-7.74zM9.545 15.568V8.184l6.545 3.692-6.545 3.692z"/>
                  </svg>
                  {settings.tournament_started ? "Watch Live on YouTube" : "Stream Starting Soon"}
                </span>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 relative z-10">
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <Card className="bgmi-metallic-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-mono">
                  Teams
                </p>
                <Users className="h-4 w-4 text-brand" />
              </div>
              <p className="text-3xl font-bold font-orbitron text-white mt-2">
                {registered}{" "}
                <span className="text-sm text-zinc-600 font-normal">
                  / {settings.max_teams}
                </span>
              </p>
              {/* Progress Bar */}
              <div className="mt-3 w-full bg-zinc-900 border border-zinc-800/80 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-brand to-orange-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bgmi-metallic-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-mono">
                  Slots Left
                </p>
                <Target className="h-4 w-4 text-yellow-500" />
              </div>
              <p className="text-3xl font-bold font-orbitron text-brand mt-2">
                {slotsLeft}
              </p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider mt-2.5">
                Available Slots
              </p>
            </CardContent>
          </Card>

          <Card className="bgmi-metallic-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-mono">
                  Entry Fee
                </p>
                <IndianRupee className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-3xl font-bold font-orbitron text-white mt-2">
                {formatCurrency(settings.entry_fee)}
              </p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider mt-2.5">
                Per Squad
              </p>
            </CardContent>
          </Card>

          <Card className="bgmi-metallic-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400 uppercase tracking-widest font-mono">
                  Date & Time
                </p>
                <Calendar className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-sm font-semibold text-zinc-200 mt-3 font-mono leading-tight">
                {new Date(settings.tournament_date).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-wider mt-2">
                IST Schedule
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Countdown section */}
      <section className="mx-auto max-w-6xl px-4 py-8 relative z-10">
        <div className="rounded-2xl border border-zinc-900/80 bg-zinc-950/40 p-6 sm:p-10 bgmi-metallic-card text-center shadow-xl">
          <h2 className="text-2xl sm:text-4xl font-teko uppercase tracking-widest text-brand mb-6">
            Tournament Starts In
          </h2>
          <div className="mx-auto max-w-lg">
            <CountdownTimer targetDate={settings.tournament_date} />
          </div>
        </div>
      </section>

      {/* Maps Section */}
      <section className="mx-auto max-w-6xl px-4 py-8 relative z-10">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-5xl font-teko uppercase tracking-wider text-white">
            Tournament Maps
          </h2>
          <div className="h-0.5 w-16 bg-brand mx-auto mt-2" />
        </div>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
          <Card className="bgmi-metallic-card relative overflow-hidden group">
            {getMapBackground(settings.r1_map) && (
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-40 transition-opacity duration-500"
                style={{ backgroundImage: `url(${getMapBackground(settings.r1_map)})` }}
              />
            )}
            <CardContent className="pt-6 text-center flex flex-col items-center relative z-10">
              <div className="rounded-full bg-black/60 backdrop-blur-sm p-3 border border-zinc-800 mb-3">
                <Map className="h-6 w-6 text-green-500" />
              </div>
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono drop-shadow-md">
                Round 1
              </p>
              <p className="text-3xl font-bold font-teko text-white uppercase tracking-wide mt-1 drop-shadow-lg">
                {settings.r1_map || "TBA"}
              </p>
            </CardContent>
          </Card>
          <Card className="bgmi-metallic-card relative overflow-hidden group">
            {getMapBackground(settings.r2_map) && (
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-40 transition-opacity duration-500"
                style={{ backgroundImage: `url(${getMapBackground(settings.r2_map)})` }}
              />
            )}
            <CardContent className="pt-6 text-center flex flex-col items-center relative z-10">
              <div className="rounded-full bg-black/60 backdrop-blur-sm p-3 border border-zinc-800 mb-3">
                <Map className="h-6 w-6 text-yellow-600" />
              </div>
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono drop-shadow-md">
                Round 2
              </p>
              <p className="text-3xl font-bold font-teko text-white uppercase tracking-wide mt-1 drop-shadow-lg">
                {settings.r2_map || "TBA"}
              </p>
            </CardContent>
          </Card>
          <Card className="bgmi-metallic-card relative overflow-hidden group">
            {getMapBackground(settings.r3_map) && (
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-20 group-hover:opacity-40 transition-opacity duration-500"
                style={{ backgroundImage: `url(${getMapBackground(settings.r3_map)})` }}
              />
            )}
            <CardContent className="pt-6 text-center flex flex-col items-center relative z-10">
              <div className="rounded-full bg-black/60 backdrop-blur-sm p-3 border border-zinc-800 mb-3">
                <Map className="h-6 w-6 text-green-400" />
              </div>
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono drop-shadow-md">
                Round 3
              </p>
              <p className="text-3xl font-bold font-teko text-white uppercase tracking-wide mt-1 drop-shadow-lg">
                {settings.r3_map || "TBA"}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Prize Pool Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 relative z-10">
        <div className="text-center mb-8">
          <h2 className="text-3xl sm:text-5xl font-teko uppercase tracking-wider text-white">
            Prize Pool Distribution
          </h2>
          <div className="h-0.5 w-16 bg-brand mx-auto mt-2" />
        </div>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {prizes.map((p) => {
            const Icon = p.icon;
            return (
              <Card
                key={p.place}
                className={`bgmi-metallic-card border ${p.color}`}
              >
                <CardContent className="pt-6 text-center flex flex-col items-center">
                  <div className="rounded-full bg-black/40 p-3 border border-zinc-800 mb-3">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">
                    {p.badge}
                  </p>
                  <p className="text-3xl font-bold font-teko text-white uppercase tracking-wide mt-1">
                    {p.place} Place
                  </p>
                  <p className="mt-1 text-2xl font-bold font-orbitron text-brand-hover">
                    {p.amount}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="mt-8 text-center text-sm font-mono text-zinc-400 bg-zinc-950/40 p-4 rounded-xl border border-zinc-900/50">
          <span className="text-brand font-bold">Payout Timeline:</span> Prize money is processed and paid out to the winning team&apos;s captain within 3 to 7 working days after match result verification.
        </div>
      </section>

      {/* Quick Rules Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 pb-24 relative z-10">
        <div className="rounded-2xl border border-zinc-900 bg-zinc-950/30 p-6 sm:p-8 bgmi-metallic-card mb-8">
          <div className="flex items-center gap-3 mb-6">
            <ScrollText className="h-6 w-6 text-brand" />
            <h2 className="text-2xl sm:text-3xl font-teko uppercase tracking-wider text-white">
              Rules & Guidelines Summary
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 text-sm text-zinc-400">
            <div className="flex gap-3">
              <span className="text-brand font-mono font-bold">ELIGIBILITY:</span>
              <p>
                Players must use their registered BGMI IDs. 4 Main + 1 Sub. One player per account, one team per player. Double entries lead to immediate disqualification.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-brand font-mono font-bold">FAIR PLAY:</span>
              <p>
                Strict anti-cheat enforcement. No emulators, no teaming, no account sharing, no bug abuse. Suspicious gameplay requires POV recording submission upon request.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-brand font-mono font-bold">DISPUTES:</span>
              <p>
                Match disputes must be raised via Contact Support within 30 minutes of the match ending, accompanied by unedited video/screenshot proof. Organizer review is final.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="text-brand font-mono font-bold">SKILL BASED:</span>
              <p>
                Winners are decided purely by in-game match performance and our published points scoring system. No random draws, no gambling, and no wagering involved.
              </p>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-zinc-900 flex flex-wrap gap-4 justify-between items-center">
            <p className="text-xs text-zinc-500 font-mono max-w-xl">
              Registration fee covers tournament operational costs and does not guarantee any prize winnings. 
              Prize money is awarded only to eligible winners after result verification.
            </p>
            <Link href="/rules">
              <Button
                variant="ghost"
                className="font-semibold text-xs tracking-wider uppercase hover:text-brand hover:bg-transparent flex items-center gap-1.5"
              >
                Read Full Rulebook
                <ArrowRight className="h-4 w-4 text-brand" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
