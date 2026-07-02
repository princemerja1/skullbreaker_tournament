import type { Metadata } from "next";
import { Play, Calendar } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

import { getVideos } from "@/lib/content";

export const metadata: Metadata = {
  title: "Videos, Highlights & Media | SkullBreaker Esports",
  description:
    "Watch dynamic esports game highlights, stream highlights, promotional videos, and clips from SkullBreaker Esports (SB) teams and creators.",
  alternates: {
    canonical: "/media",
  },
};

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const videos = await getVideos();

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-16 text-center animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            Our <span className="text-brand">Media</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl mx-auto text-lg">
            Watch our latest VODs, highlights, and behind-the-scenes content from SkullBreaker.
          </p>
        </div>

        {videos.length === 0 ? (
          <p className="text-center text-zinc-500 font-sans py-20">No media available at the moment.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video: any, i: number) => (
              <div key={video.id} className="group cursor-pointer animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand transition-colors mb-4">
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                    style={{ backgroundImage: `url(${video.thumbnail_url || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop'})` }}
                  />
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
                  
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-14 w-14 rounded-full bg-brand/90 flex items-center justify-center shadow-lg shadow-brand/20 group-hover:scale-110 transition-transform">
                      <Play className="h-6 w-6 text-white ml-1 fill-current" />
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-brand border border-brand/30 px-2 py-0.5">
                    VOD
                  </span>
                  <div className="flex items-center gap-2 text-zinc-500 text-xs font-bold tracking-widest font-sans">
                    <Calendar className="h-3 w-3" />
                    {formatDateTime(video.published_at || video.created_at)}
                  </div>
                </div>
                
                <h3 className="text-xl font-bold uppercase text-white group-hover:text-brand transition-colors">
                  {video.title}
                </h3>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
