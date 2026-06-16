import { getCreators } from "@/lib/organization";
import { Video, Tv, Play, Camera } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function CreatorsPage() {
  const creators = await getCreators();

  return (
    <div className="min-h-screen bg-black pt-24 pb-24 px-4 grid-pattern relative overflow-hidden">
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
                          <Play className="h-5 w-5 text-white" />
                        </Link>
                      )}
                      {creator.social_links?.twitch && (
                        <Link href={creator.social_links.twitch} target="_blank" className="bg-zinc-900 hover:bg-[#6441a5] p-2 rounded-full transition-colors">
                          <Tv className="h-5 w-5 text-white" />
                        </Link>
                      )}
                      {creator.social_links?.instagram && (
                        <Link href={creator.social_links.instagram} target="_blank" className="bg-zinc-900 hover:bg-pink-600 p-2 rounded-full transition-colors">
                          <Camera className="h-5 w-5 text-white" />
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
