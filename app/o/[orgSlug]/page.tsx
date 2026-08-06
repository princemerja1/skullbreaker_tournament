import Link from "next/link";
import { getOrgBranding } from "@/lib/org-context";
import { createServiceClient } from "@/lib/supabase/server";
import { Trophy, ChevronRight, Users, Calendar, Mail, Phone, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { orgSlug } = await params;
  const branding = await getOrgBranding(orgSlug);
  const title = `${branding.orgName} - SkullBreaker`;
  const description = `Official esports platform and tournaments hosted by ${branding.orgName} on SkullBreaker.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: `${branding.orgName} - SkullBreaker`,
      images: branding.logoUrl ? [{ url: branding.logoUrl }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: branding.logoUrl ? [branding.logoUrl] : [],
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

  return (
    <div>
      {/* Hero Section */}
      <section className="relative py-20 px-4 overflow-hidden border-b border-zinc-900 bg-gradient-to-b from-zinc-950 via-zinc-950 to-[#050505]">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div 
            className="h-24 w-24 rounded-2xl bg-zinc-900 mx-auto mb-6 flex items-center justify-center font-bold text-3xl overflow-hidden shadow-2xl border border-zinc-800"
          >
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.orgName} className="h-full w-full object-cover" />
            ) : (
              <span style={{ color: primaryColor }}>{branding.orgName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>

          <h1 className="text-4xl md:text-6xl font-bold uppercase tracking-wider text-white mb-2">
            {branding.orgName} <span className="text-zinc-500 font-light">- SkullBreaker</span>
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

      {/* Active Tournaments Section */}
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-10 pb-4 border-b border-zinc-900">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold uppercase tracking-wider text-white">
              Official Tournaments
            </h2>
            <p className="text-zinc-400 text-sm font-sans mt-1">
              Competitions hosted by {branding.orgName} | SkullBreaker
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
                      <p className="text-xs font-mono text-zinc-400 mb-4">{branding.orgName} | SkullBreaker</p>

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
    </div>
  );
}
