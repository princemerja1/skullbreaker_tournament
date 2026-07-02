import type { Metadata } from "next";
import { getSponsors } from "@/lib/organization";
import { ExternalLink, Star } from "lucide-react";

export const metadata: Metadata = {
  title: "Official Sponsors & Partners | SkullBreaker Esports",
  description:
    "Discover the brands, gaming sponsors, and industry partners supporting the SkullBreaker Esports (SB) community and tournament infrastructure.",
  alternates: {
    canonical: "/sponsors",
  },
};

export const dynamic = "force-dynamic";

export default async function SponsorsPage() {
  const sponsors = await getSponsors();

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 relative overflow-hidden">
      {/* Decorative ambient lighting */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-20 text-center animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-6 drop-shadow-lg">
            Our <span className="text-brand">Partners</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl mx-auto text-lg leading-relaxed">
            SkullBreaker Esports is proudly supported by industry-leading brands who share our vision for the future of competitive gaming.
          </p>
        </div>

        {sponsors.length === 0 ? (
          <div className="text-center py-20 border border-zinc-900 bg-zinc-950/50 backdrop-blur-sm rounded-2xl">
            <Star className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500 font-sans text-lg">Partner announcements coming soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {sponsors.map((sponsor: any, i: number) => (
              <a 
                key={sponsor.id} 
                href={sponsor.website_url || "#"} 
                target="_blank"
                rel="noreferrer"
                className="group relative bg-zinc-950/60 border border-zinc-800 p-10 rounded-2xl flex flex-col items-center justify-center min-h-[300px] hover:border-brand/50 transition-all duration-300 hover:shadow-[0_0_40px_-10px_rgba(220,38,38,0.2)] animate-fade-in-up overflow-hidden backdrop-blur-sm"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                {/* Shine effect */}
                <div className="absolute inset-0 translate-x-[-100%] group-hover:animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 pointer-events-none" />
                
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ExternalLink className="h-5 w-5 text-brand" />
                </div>

                {sponsor.logo_url ? (
                  <div 
                    className="w-full h-32 bg-contain bg-center bg-no-repeat mb-6 transition-transform duration-500 group-hover:scale-110"
                    style={{ backgroundImage: `url(${sponsor.logo_url})` }}
                  />
                ) : (
                  <div className="w-full h-32 flex items-center justify-center mb-6">
                    <span className="text-3xl font-bold uppercase tracking-widest text-zinc-600">{sponsor.name}</span>
                  </div>
                )}
                
                <h3 className="text-xl font-bold uppercase tracking-widest text-white mt-auto">{sponsor.name}</h3>
                {sponsor.tier && (
                  <p className="text-brand text-xs font-bold tracking-widest uppercase mt-2">{sponsor.tier} Partner</p>
                )}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
