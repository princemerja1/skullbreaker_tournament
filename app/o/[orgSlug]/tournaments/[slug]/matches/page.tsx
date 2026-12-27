import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { getOrgBranding } from "@/lib/org-context";
import { ArrowLeft, Calendar, Map, Clock } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string; slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("name, game, banner_url")
    .eq("slug", slug)
    .single();

  if (!tournament) return { title: `${branding.orgName} - CHARUSAT SPOURAL` };

  const title = `${tournament.name} - ${branding.orgName} | CHARUSAT SPOURAL Matches`;
  const description = `View match schedules, timings, and map rotations for ${tournament.name} organized by ${branding.orgName} on CHARUSAT SPOURAL.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: `${branding.orgName} - CHARUSAT SPOURAL`,
      images: branding.logoUrl ? [{ url: branding.logoUrl }] : [],
    }
  };
}

export default async function OrgTournamentMatchesPage({ params }: Props) {
  const { orgSlug, slug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();

  const { data: tournament, error: tournamentError } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, is_multiple_days")
    .eq("slug", slug)
    .single();

  if (tournamentError || !tournament) {
    notFound();
  }

  const { data: matches } = await supabase
    .from("tournament_matches")
    .select("id, round_name, map_name, status, scheduled_time, match_day")
    .eq("tournament_id", tournament.id)
    .order("match_day", { ascending: true })
    .order("created_at", { ascending: true });

  const sortedMatches = matches ? [...matches].sort((a, b) => {
    if (tournament.is_multiple_days) {
      const aDay = a.match_day || 1;
      const bDay = b.match_day || 1;
      if (aDay !== bDay) {
        return aDay - bDay;
      }
    }
    if (!a.scheduled_time && !b.scheduled_time) return 0;
    if (!a.scheduled_time) return 1;
    if (!b.scheduled_time) return -1;
    return new Date(a.scheduled_time).getTime() - new Date(b.scheduled_time).getTime();
  }) : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 pt-20 relative overflow-hidden min-h-screen font-sans">
      <div className="mb-6 relative z-10">
        <Link 
          href={`/o/${orgSlug}/tournaments/${slug}`} 
          className="inline-flex items-center text-zinc-400 hover:text-white transition-colors text-sm font-bold uppercase tracking-wider font-sans"
        >
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to {tournament.name}
        </Link>
      </div>

      <div className="mb-10 text-center relative z-10">
        <div 
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider uppercase mb-3"
          style={{ backgroundColor: `${branding.primaryColor}15`, borderColor: `${branding.primaryColor}40`, color: branding.primaryColor }}
        >
          {branding.logoUrl && (
            <img src={branding.logoUrl} alt={branding.orgName} className="h-4 w-4 rounded-full object-cover" />
          )}
          <Calendar className="h-3.5 w-3.5" />
          Match Schedule
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold uppercase tracking-widest text-white leading-none mb-2">
          {tournament.name} <span style={{ color: branding.primaryColor }}>Schedule</span>
        </h1>
        <p className="text-xs font-mono text-zinc-400">
          {tournament.name} - {branding.orgName} | CHARUSAT SPOURAL
        </p>
      </div>

      <div className="space-y-4 relative z-10">
        {sortedMatches.length === 0 ? (
          <div className="glass-card p-12 text-center border border-zinc-800 rounded-xl">
            <Calendar className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-1">No Matches Scheduled</h3>
            <p className="text-zinc-500 font-sans text-sm">Check back soon for match timings from {branding.orgName}.</p>
          </div>
        ) : (
          sortedMatches.map((m) => (
            <div key={m.id} className="glass-card p-6 border border-zinc-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span 
                    className="text-xs font-mono font-bold uppercase px-2 py-0.5 rounded border"
                    style={{ color: branding.primaryColor, borderColor: `${branding.primaryColor}40`, backgroundColor: `${branding.primaryColor}10` }}
                  >
                    {m.round_name}
                  </span>
                  {m.match_day && (
                    <span className="text-xs font-mono text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
                      Day {m.match_day}
                    </span>
                  )}
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                    m.status === 'completed' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                    m.status === 'active' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {m.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm font-sans text-zinc-300 mt-2">
                  <div className="flex items-center gap-1.5">
                    <Map className="h-4 w-4 text-zinc-500" />
                    <span>Map: <strong className="text-white">{m.map_name || 'TBA'}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-zinc-500" />
                    <span>Time: <strong className="text-white">{m.scheduled_time ? formatDateTime(m.scheduled_time) : 'TBA'}</strong></span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
