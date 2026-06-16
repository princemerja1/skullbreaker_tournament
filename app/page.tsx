import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy, Users, Play, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getYoutubeVideoId(url: string) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

export default async function BrandHomePage() {
  const supabase = await createClient();
  const { data: liveStreamContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", "home-live-stream")
    .single();

  const { data: heroVideoContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", "home-hero-video")
    .single();

  const liveVideoId = getYoutubeVideoId(liveStreamContent?.content || "");
  const heroVideoLink = heroVideoContent?.content || null;

  // In the future, we'll fetch active tournaments, latest news, and sponsors from the DB
  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center overflow-hidden border-b border-zinc-900/50">
        {heroVideoLink ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          >
            <source src={heroVideoLink} type="video/mp4" />
          </video>
        ) : (
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-30 mix-blend-luminosity"></div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
        <div className="absolute inset-0 hero-gradient"></div>
        
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto flex flex-col items-center animate-fade-in-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-1.5 text-xs font-bold text-brand tracking-widest uppercase mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand"></span>
            </span>
            The Next Era of Esports
          </div>
          
          <h1 className="text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-bold uppercase tracking-wider text-white drop-shadow-2xl leading-[0.9] mb-6">
            Skull<span className="text-brand">Breaker</span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 font-sans max-w-2xl mx-auto mb-10">
            Professional rosters. High-stakes tournaments. A community forged in battle. Welcome to the premier esports organization.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link href="/tournaments">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-heading tracking-widest uppercase bg-brand hover:bg-brand-hover text-white rounded-none border-b-4 border-brand-muted active:border-b-0 active:mt-1 transition-all">
                View Tournaments
              </Button>
            </Link>
            <Link href="/rosters">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-heading tracking-widest uppercase bg-transparent border-zinc-700 text-white hover:bg-zinc-900 rounded-none hover:border-brand transition-all">
                Meet The Rosters
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {liveVideoId && (
        <section className="py-16 px-4 bg-[#050505] border-y border-brand/20 relative z-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(230,0,40,0.1),transparent)] pointer-events-none"></div>
          <div className="max-w-5xl mx-auto relative">
            <div className="flex items-center gap-3 mb-6">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              <h2 className="text-2xl md:text-3xl font-bold uppercase text-white tracking-widest">Live Action</h2>
            </div>
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 shadow-[0_0_50px_-12px_rgba(230,0,40,0.3)] bg-black">
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${liveVideoId}?autoplay=1&mute=1`}
                title="Live Stream"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              ></iframe>
            </div>
          </div>
        </section>
      )}

      {/* Featured Section */}
      <section className="py-24 px-4 bg-black grid-pattern relative">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">What We Do</h2>
              <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">Dominate Every Arena</h3>
            </div>
            <Link href="/about" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
              About Us <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card p-8 group">
              <Users className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" />
              <h4 className="text-2xl font-bold uppercase text-white mb-3">Elite Rosters</h4>
              <p className="text-zinc-400 text-sm leading-relaxed font-sans">
                Home to championship-winning teams across BGMI, Valorant, and FreeFire. Our players represent the pinnacle of competitive gaming.
              </p>
            </div>
            <div className="glass-card p-8 group">
              <Trophy className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" />
              <h4 className="text-2xl font-bold uppercase text-white mb-3">Tournaments</h4>
              <p className="text-zinc-400 text-sm leading-relaxed font-sans">
                We host premium tournaments with massive prize pools, professional casting, and flawless execution. Compete against the best.
              </p>
            </div>
            <div className="glass-card p-8 group">
              <Play className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" />
              <h4 className="text-2xl font-bold uppercase text-white mb-3">Content & Media</h4>
              <p className="text-zinc-400 text-sm leading-relaxed font-sans">
                Beyond the matches. We produce high-quality VODs, behind-the-scenes documentaries, and engaging streams for our fans.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Latest News / Announcements Placeholder */}
      <section className="py-24 px-4 bg-[#050505] border-t border-zinc-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
              <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">Latest Updates</h2>
              <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">News & Announcements</h3>
            </div>
            <Link href="/news" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
              View All News <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="group cursor-pointer">
                <div className="aspect-video bg-zinc-900 mb-4 overflow-hidden relative">
                  <div className="absolute inset-0 bg-brand/20 opacity-0 group-hover:opacity-100 transition-opacity z-10 mix-blend-overlay"></div>
                  <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-700 font-heading text-xl">
                    IMAGE PLACEHOLDER
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-brand font-bold tracking-widest mb-2">
                  <Calendar className="h-3 w-3" />
                  MAY 24, 2026
                </div>
                <h4 className="text-lg font-bold uppercase text-zinc-100 group-hover:text-brand transition-colors line-clamp-2">
                  SkullBreaker Announces New Valorant Roster for VCT 2026
                </h4>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
