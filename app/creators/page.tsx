import type { Metadata } from "next";
import { getCreators } from "@/lib/organization";
import { Video } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Content Creators & Streamers | SkullBreaker Esports",
  description:
    "Meet the official content creators, live streamers, and entertainers representing SkullBreaker Esports (SB) across YouTube, Twitch, and Instagram.",
  alternates: {
    canonical: "/creators",
  },
};

export const revalidate = 86400; // 24 hours ISR cached

export default async function CreatorsPage() {
  const creators = await getCreators();

  const schemas = creators.map((creator: any) => ({
    "@context": "https://schema.org",
    "@type": "Person",
    "name": creator.ign,
    "jobTitle": "Content Creator",
    "worksFor": {
      "@type": "Organization",
      "name": "SkullBreaker Esports",
      "url": "https://www.skullbreaker.in"
    },
    "sameAs": [
      creator.social_links?.youtube,
      creator.social_links?.twitch,
      creator.social_links?.instagram
    ].filter(Boolean)
  }));

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 relative overflow-hidden">
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-16 text-center animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            Content <span className="text-brand">Creators</span>
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto font-sans text-lg">
            The faces of SkullBreaker. Watch them dominate the leaderboards, entertain the masses, and push the boundaries of gaming content.
          </p>
        </div>

        {creators.length === 0 ? (
          <div className="text-center py-20 border border-zinc-900 bg-zinc-950/50 backdrop-blur-sm rounded-2xl">
            <Video className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
            <p className="text-zinc-500 font-sans text-lg">New creators joining the roster soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {creators.map((creator: any, i: number) => (
              <div 
                key={creator.id} 
                className="group relative bg-zinc-950 border border-zinc-900 overflow-hidden hover:border-brand/50 transition-colors animate-fade-in-up"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="aspect-[4/5] bg-zinc-900 relative">
                  {creator.photo_url ? (
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                      style={{ backgroundImage: `url('${creator.photo_url}')` }}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center opacity-20">
                      <Video className="h-20 w-20 text-zinc-600" />
                    </div>
                  )}
                  
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-80 group-hover:opacity-100 transition-opacity"></div>
                  
                  <div className="absolute bottom-0 left-0 w-full p-6 sm:p-8 transform translate-y-4 group-hover:translate-y-0 transition-transform">
                    <p className="text-xs font-sans text-brand font-bold tracking-widest uppercase mb-1">
                      {creator.role}
                    </p>
                    <h3 className="text-3xl sm:text-4xl font-bold uppercase text-white drop-shadow-md mb-4">
                      {creator.ign}
                    </h3>

                    {/* Social Links */}
                    <div className="flex items-center gap-3 transition-opacity">
                      {creator.social_links?.youtube && (
                        <Link href={creator.social_links.youtube} target="_blank" className="bg-zinc-900 hover:bg-red-600 p-2 rounded-full transition-colors">
                          <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                        </Link>
                      )}
                      {creator.social_links?.twitch && (
                        <Link href={creator.social_links.twitch} target="_blank" className="bg-zinc-900 hover:bg-[#6441a5] p-2 rounded-full transition-colors">
                          <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2H3v16h5v4l4-4h5l4-4V2z"></path><path d="M11 11V7"></path><path d="M16 11V7"></path></svg>
                        </Link>
                      )}
                      {creator.social_links?.instagram && (
                        <Link href={creator.social_links.instagram} target="_blank" className="bg-zinc-900 hover:bg-pink-600 p-2 rounded-full transition-colors">
                          <svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
