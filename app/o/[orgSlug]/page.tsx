import Link from "next/link";
import { getOrgBranding } from "@/lib/org-context";
import { createServiceClient } from "@/lib/supabase/server";
import { Trophy, ChevronRight, Users, Calendar, Mail, Phone, Globe, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

function getYoutubeVideoId(url: string) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);
  const title = `${branding.orgName} - CHARUSAT SPOURAL`;
  const description = `Official esports platform and tournaments hosted by ${branding.orgName} on CHARUSAT SPOURAL.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: `${branding.orgName} - CHARUSAT SPOURAL`,
      images: branding.bannerUrl ? [{ url: branding.bannerUrl }] : (branding.logoUrl ? [{ url: branding.logoUrl }] : []),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: branding.bannerUrl ? [branding.bannerUrl] : (branding.logoUrl ? [branding.logoUrl] : []),
    }
  };
}

export default async function OrgPublicHomePage({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);

  const supabase = createServiceClient();
  const { data: tournaments } = await supabase
    .from("tournaments")
    .select("id, name, slug, game, status, max_teams, banner_url, prize_pool, entry_fee, start_date, format")
    .eq("org_id", branding.orgId)
    .not("slug", "like", "%-admin")
    .order("created_at", { ascending: false });

  const tournamentList = tournaments || [];
  const primaryColor = branding.primaryColor;

  // Check for active Live Stream for this organization's tournaments
  let activeOrgStreamUrl: string | null = null;
  let activeOrgStreamTitle: string | null = null;

  if (tournamentList.length > 0) {
    const tournamentIds = tournamentList.map(t => t.id);
    const slugs = tournamentIds.flatMap(id => [`tournament-${id}-live-stream`, `tournament-${id}-live-stream-active`]);
    
    const { data: streamContents } = await supabase
      .from("content")
      .select("slug, content")
      .in("slug", slugs);

    if (streamContents) {
      for (const t of tournamentList) {
        const isActive = streamContents.find(c => c.slug === `tournament-${t.id}-live-stream-active`)?.content === "true";
        const streamUrl = streamContents.find(c => c.slug === `tournament-${t.id}-live-stream`)?.content;
        if (isActive && streamUrl) {
          activeOrgStreamUrl = streamUrl;
          activeOrgStreamTitle = t.name;
          break;
        }
      }
    }
  }

  const liveVideoId = getYoutubeVideoId(activeOrgStreamUrl || "");

  return (
    <div>
      {/* Hero Section */}
      <section className="relative py-24 px-4 overflow-hidden border-b border-zinc-900 bg-zinc-950">
        {/* Background Image / Banner */}
        {branding.bannerUrl ? (
          <div className="absolute inset-0 z-0">
            <img 
              src={branding.bannerUrl} 
              alt={`${branding.orgName} Hero Banner`} 
              className="w-full h-full object-cover opacity-30 scale-105 filter blur-[0.5px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-zinc-950/60" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950 via-zinc-950 to-[#050505] z-0" />
        )}

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div 
            className="h-24 w-24 mx-auto mb-6 flex items-center justify-center font-bold text-3xl drop-shadow-2xl"
          >
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.orgName} className="h-full w-full object-contain" />
            ) : (
              <span style={{ color: primaryColor }}>{branding.orgName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>

          <h1 className="text-4xl md:text-6xl font-bold uppercase tracking-wider text-white mb-2">
            {branding.orgName} <span className="text-zinc-500 font-light">- CHARUSAT SPOURAL</span>
          </h1>

          {branding.tagline && (
            <p className="text-zinc-400 font-sans text-lg md:text-xl max-w-2xl mx-auto mb-8 font-light">
              {branding.tagline}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href={`/o/${orgSlug}/tournaments`}>
              <Button 
                size="lg" 
                className="font-bold uppercase tracking-wider text-white shadow-lg gap-2"
                style={{ backgroundColor: primaryColor }}
              >
                Explore Tournaments <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Live Stream Broadcast Section (Specific to this Org) */}
      {liveVideoId && (
        <section className="py-12 px-4 max-w-7xl mx-auto border-b border-zinc-900">
          <div className="flex items-center gap-3 mb-6">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
            </span>
            <h2 className="text-xl md:text-2xl font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Radio className="h-5 w-5" style={{ color: primaryColor }} />
              Live Broadcast: {activeOrgStreamTitle || branding.orgName}
            </h2>
          </div>

          <div className="aspect-video w-full max-w-5xl mx-auto rounded-2xl overflow-hidden border border-zinc-800 bg-black shadow-2xl">
            <iframe
              src={`https://www.youtube.com/embed/${liveVideoId}?autoplay=1&mute=1`}
              title={`${branding.orgName} Live Stream`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </section>
      )}

      {/* Active Tournaments Section */}
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-10 pb-4 border-b border-zinc-900">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-wider text-white">
              Official Tournaments
            </h2>
            <p className="text-zinc-400 text-sm font-sans mt-1">
              Competitions hosted by {branding.orgName} | CHARUSAT SPOURAL
            </p>
          </div>
          <Link href={`/o/${orgSlug}/tournaments`}>
            <Button variant="outline" size="sm" className="border-zinc-800 text-zinc-300 hover:text-white text-xs font-mono">
              View All →
            </Button>
          </Link>
        </div>

        {tournamentList.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900/40 border border-zinc-800 rounded-2xl">
            <Trophy className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-1">No Active Tournaments</h3>
            <p className="text-zinc-500 font-sans text-sm">Check back soon for upcoming events from {branding.orgName}.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournamentList.map((t) => (
              <Link key={t.id} href={`/o/${orgSlug}/tournaments/${t.slug}`}>
                <div className="glass-card group h-full flex flex-col rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-700 transition-all">
                  <div className="aspect-video relative bg-zinc-900 overflow-hidden border-b border-zinc-800">
                    {t.banner_url ? (
                      <img src={t.banner_url} alt={t.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Trophy className="h-10 w-10 text-zinc-700" />
                      </div>
                    )}
                    <span 
                      className={`absolute top-3 left-3 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded ${
                        t.status === 'registration' ? 'bg-brand text-white' : 'bg-zinc-900/90 text-zinc-300 border border-zinc-700'
                      }`}
                    >
                      {t.status}
                    </span>
                    {branding.logoUrl && (
                      <img 
                        src={branding.logoUrl} 
                        alt={branding.orgName} 
                        className="absolute bottom-3 right-3 h-8 w-8 rounded-full border border-zinc-700 object-cover bg-black/80 p-0.5 shadow-lg" 
                      />
                    )}
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span 
                          className="text-[10px] font-bold tracking-widest uppercase px-2 py-0.5 rounded border"
                          style={{ color: primaryColor, borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}10` }}
                        >
                          {t.game}
                        </span>
                        <span className="text-zinc-500 text-xs font-mono uppercase">{t.format}</span>
                      </div>
                      <h3 className="text-xl font-bold uppercase text-white mb-1 group-hover:text-white transition-colors">{t.name}</h3>
                      <p className="text-xs font-mono text-zinc-400 mb-4">{branding.orgName} | CHARUSAT SPOURAL</p>

                      <div className="grid grid-cols-2 gap-3 text-xs font-mono text-zinc-400 mb-6">
                        <div>Prize Pool: <span className="text-white font-bold block">{t.prize_pool || 'TBA'}</span></div>
                        <div>Entry Fee: <span className="text-white font-bold block">{t.entry_fee > 0 ? formatCurrency(t.entry_fee) : 'FREE'}</span></div>
                        <div>Slots: <span className="text-white font-bold block">{t.max_teams}</span></div>
                        <div>Start: <span className="text-white font-bold block">{t.start_date ? formatDateTime(t.start_date) : 'TBA'}</span></div>
                      </div>
                    </div>

                    <Button 
                      className="w-full text-white font-bold uppercase tracking-wider text-xs border transition-all"
                      style={{ backgroundColor: `${primaryColor}20`, borderColor: primaryColor, color: primaryColor }}
                    >
                      View Details <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Connect & Contact Section */}
      <section className="py-16 px-4 max-w-7xl mx-auto border-t border-zinc-900">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4">
            <h3 className="text-lg font-bold uppercase tracking-wider text-white flex items-center gap-2">
              About {branding.orgName}
            </h3>
            {branding.tagline && (
              <p className="text-sm text-zinc-300 font-sans">{branding.tagline}</p>
            )}
            <div className="space-y-2 text-xs font-mono text-zinc-400 pt-2">
              {branding.contactEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-brand" />
                  <a href={`mailto:${branding.contactEmail}`} className="hover:text-white underline">{branding.contactEmail}</a>
                </div>
              )}
              {branding.contactPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-brand" />
                  <a href={`tel:${branding.contactPhone}`} className="hover:text-white">{branding.contactPhone}</a>
                </div>
              )}
              {branding.websiteUrl && (
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-brand" />
                  <a href={branding.websiteUrl} target="_blank" rel="noreferrer" className="hover:text-white underline">{branding.websiteUrl}</a>
                </div>
              )}
            </div>
          </div>

          <div className="glass-card p-6 border border-zinc-800 rounded-xl space-y-4">
            <h3 className="text-lg font-bold uppercase tracking-wider text-white">
              Official Social Channels
            </h3>
            <p className="text-xs text-zinc-400 font-sans">
              Follow {branding.orgName} on social platforms for live tournament updates and community announcements.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {branding.socialLinks.youtube && (
                <a 
                  href={branding.socialLinks.youtube} 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-4 py-2 bg-red-600/10 border border-red-600/30 text-red-400 hover:bg-red-600 hover:text-white text-xs font-bold font-mono rounded-lg transition-colors flex items-center gap-2"
                >
                  YouTube
                </a>
              )}
              {branding.socialLinks.instagram && (
                <a 
                  href={branding.socialLinks.instagram} 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-4 py-2 bg-pink-600/10 border border-pink-600/30 text-pink-400 hover:bg-pink-600 hover:text-white text-xs font-bold font-mono rounded-lg transition-colors flex items-center gap-2"
                >
                  Instagram
                </a>
              )}
              {branding.socialLinks.discord && (
                <a 
                  href={branding.socialLinks.discord} 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-4 py-2 bg-indigo-600/10 border border-indigo-600/30 text-indigo-400 hover:bg-indigo-600 hover:text-white text-xs font-bold font-mono rounded-lg transition-colors flex items-center gap-2"
                >
                  Discord
                </a>
              )}
              {branding.socialLinks.twitter && (
                <a 
                  href={branding.socialLinks.twitter} 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-4 py-2 bg-sky-600/10 border border-sky-600/30 text-sky-400 hover:bg-sky-600 hover:text-white text-xs font-bold font-mono rounded-lg transition-colors flex items-center gap-2"
                >
                  Twitter / X
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
