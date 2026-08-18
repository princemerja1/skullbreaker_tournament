import type { Metadata } from "next";
import Link from "next/link";
import { Users, Crosshair, Target } from "lucide-react";

import { getOrgTeams } from "@/lib/organization";

export const metadata: Metadata = {
  title: "Esports Teams & Rosters | SkullBreaker Esports",
  description:
    "Meet the elite professional players and squads competing under the SkullBreaker Esports banner in BGMI, Valorant, and other premier titles.",
  alternates: {
    canonical: "/rosters",
  },
};

export const revalidate = 86400; // 24 hours ISR cached

export default async function RostersPage() {
  const rosters = await getOrgTeams();

  const schemas = rosters.map((roster: any) => ({
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    "name": roster.name,
    "sport": "Esports",
    "subOrganization": {
      "@type": "Organization",
      "name": "SkullBreaker Esports",
      "url": "https://www.skullbreaker.in"
    },
    "member": roster.org_players?.map((player: any) => ({
      "@type": "OrganizationRole",
      "member": {
        "@type": "Person",
        "name": player.real_name || player.ign,
        "alternateName": player.ign,
        "jobTitle": player.role,
        "sameAs": [
          player.social_links?.youtube,
          player.social_links?.instagram
        ].filter(Boolean)
      },
      "roleName": player.role
    }))
  }));

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <div className="max-w-7xl mx-auto">
        <div className="mb-16 text-center animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            Our <span className="text-brand">Rosters</span>
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto font-sans">
            Meet the elite competitors flying the SkullBreaker banner across multiple esports titles.
          </p>
        </div>

        <div className="space-y-24">
          {rosters.length === 0 ? (
            <p className="text-center text-zinc-500 font-sans">No rosters available at the moment.</p>
          ) : rosters.map((roster: any) => {
            const Icon = roster.game.toLowerCase().includes('valorant') ? Crosshair : Target;
            return (
              <div key={roster.id} className="animate-fade-in-up">
                <div className="flex items-center gap-4 mb-8 pb-4 border-b border-zinc-900">
                  <div className="p-3 flex items-center justify-center min-w-[56px]">
                    {roster.game.toLowerCase() === 'bgmi' ? (
                      <img src="/logos/bgmi.png" alt="BGMI" className="h-8 object-contain" />
                    ) : roster.game.toLowerCase() === 'valorant' ? (
                      <img src="/logos/valorant.png" alt="Valorant" className="h-8 object-contain" />
                    ) : (
                      <Icon className="h-8 w-8 text-brand" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-4xl font-bold uppercase text-white">{roster.name}</h2>
                    <p className="text-sm font-sans text-brand tracking-widest uppercase font-bold">{roster.game}</p>
                  </div>
                </div>
                
                <p className="text-zinc-400 mb-8 max-w-3xl font-sans">{roster.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {roster.org_players?.map((player: any) => (
                    <div key={player.id} className="group relative bg-zinc-950 border border-zinc-900 overflow-hidden hover:border-brand transition-colors">
                      <div className="aspect-[3/4] bg-zinc-900 relative">
                        {player.photo_url ? (
                          <div 
                            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                            style={{ backgroundImage: `url('${player.photo_url}')` }}
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center opacity-20">
                            <Users className="h-20 w-20 text-zinc-600" />
                          </div>
                        )}
                        
                        {/* Hover gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-80 group-hover:opacity-100 transition-opacity"></div>
                        
                        <div className="absolute bottom-0 left-0 w-full p-6 transform translate-y-2 group-hover:translate-y-0 transition-transform">
                          <p className="text-xs font-sans text-brand font-bold tracking-widest uppercase mb-1">
                            {player.role}
                          </p>
                          <h3 className="text-3xl font-bold uppercase text-white drop-shadow-md">
                            {player.ign}
                          </h3>
                          <p className="text-sm font-sans text-zinc-400 mb-3">
                            {player.real_name}
                          </p>

                          {/* Social Links */}
                          <div className="flex items-center gap-3">
                            {player.social_links?.youtube && (
                              <a href={player.social_links.youtube} target="_blank" rel="noopener noreferrer" className="bg-zinc-900 hover:bg-red-600 p-2 rounded-full transition-colors cursor-pointer">
                                <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                              </a>
                            )}
                            {player.social_links?.instagram && (
                              <a href={player.social_links.instagram} target="_blank" rel="noopener noreferrer" className="bg-zinc-900 hover:bg-pink-600 p-2 rounded-full transition-colors cursor-pointer">
                                <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  );
}
