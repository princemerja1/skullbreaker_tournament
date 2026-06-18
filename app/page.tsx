import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy, Users, Play, Calendar, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { getNews, getVideos } from "@/lib/content";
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

  const { data: liveStreamActiveContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", "home-live-stream-active")
    .single();

  const { data: heroVideoContent } = await supabase
    .from("content")
    .select("content")
    .eq("slug", "home-hero-video")
    .single();

  const liveVideoId = getYoutubeVideoId(liveStreamContent?.content || "");
  const isLiveActive = liveStreamActiveContent?.content === "true";
  const heroVideoLink = heroVideoContent?.content || null;

  const newsItems = await getNews();
  const videos = await getVideos();
  const latestNews = newsItems.slice(0, 3);
  const latestVideos = videos.slice(0, 3);

  // In the future, we'll fetch active tournaments and sponsors from the DB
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
              {isLiveActive ? (
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              ) : (
                <span className="relative flex h-3 w-3">
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-zinc-500"></span>
                </span>
              )}
              <h2 className="text-2xl md:text-3xl font-bold uppercase text-white tracking-widest">
                {isLiveActive ? "Live Action" : "Upcoming Stream"}
              </h2>
            </div>
            
            <Link href={liveStreamContent?.content || "#"} target="_blank" className="block aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 shadow-[0_0_50px_-12px_rgba(230,0,40,0.3)] bg-black group relative cursor-pointer">
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                style={{ backgroundImage: `url('https://img.youtube.com/vi/${liveVideoId}/maxresdefault.jpg')` }}
              />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`h-20 w-20 rounded-full ${isLiveActive ? 'bg-red-600/90 shadow-[0_0_30px_rgba(230,0,40,0.6)]' : 'bg-brand/90 shadow-[0_0_30px_rgba(230,57,70,0.6)]'} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                  <Play className="h-8 w-8 text-white ml-2 fill-current" />
                </div>
              </div>
              <div className="absolute top-6 left-6 flex items-center gap-2">
                {isLiveActive ? (
                  <>
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                    <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded uppercase tracking-widest shadow-lg">Live Now</span>
                  </>
                ) : (
                  <>
                    <span className="relative flex h-3 w-3">
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-zinc-400"></span>
                    </span>
                    <span className="bg-zinc-900/80 backdrop-blur-md border border-zinc-700 text-zinc-300 text-xs font-bold px-3 py-1 rounded uppercase tracking-widest shadow-lg">Scheduled</span>
                  </>
                )}
              </div>
            </Link>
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

      {/* Latest News Section */}
      {latestNews.length > 0 && (
        <section className="py-24 px-4 bg-[#050505] border-t border-zinc-900/50 relative">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(230,0,40,0.05),transparent)] pointer-events-none"></div>
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12">
              <div>
                <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">Headlines</h2>
                <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">Latest News</h3>
              </div>
              <Link href="/news" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
                View All News <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestNews.map((item) => (
                <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block">
                  <div className="aspect-video relative overflow-hidden bg-zinc-900">
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                      style={{ backgroundImage: `url('${item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded shadow-[0_0_10px_rgba(230,57,70,0.5)]">
                      NEWS
                    </span>
                  </div>
                  
                  <div className="flex-1 flex flex-col p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <p className="text-zinc-500 text-[11px] font-bold tracking-widest font-sans flex items-center gap-1.5 uppercase">
                        <Calendar className="h-3 w-3" />
                        {formatDateTime(item.published_at || item.created_at)}
                      </p>
                    </div>
                    <h3 className="text-xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-zinc-400 font-sans text-sm line-clamp-2 flex-1 mb-4">
                      {item.content}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-zinc-300 group-hover:text-brand transition-colors mt-auto">
                      Read More <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Media Section */}
      {latestVideos.length > 0 && (
        <section className="py-24 px-4 bg-black border-t border-zinc-900/50">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-end mb-12">
              <div>
                <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">Watch</h2>
                <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">Latest Media</h3>
              </div>
              <Link href="/media" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
                View All Media <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestVideos.map((video: any, i: number) => (
                <Link href={video.content || "#"} target="_blank" key={video.id} className="group cursor-pointer block" style={{ animationDelay: `${i * 100}ms` }}>
                  <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-colors mb-4 rounded-xl shadow-[0_0_15px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_20px_rgba(230,57,70,0.1)]">
                    <div 
                      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                      style={{ backgroundImage: `url('${video.thumbnail_url || 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop'}')` }}
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
                    
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="h-14 w-14 rounded-full bg-brand/90 flex items-center justify-center shadow-[0_0_20px_rgba(230,57,70,0.5)] group-hover:scale-110 transition-transform">
                        <Play className="h-6 w-6 text-white ml-1 fill-current" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-brand border border-brand/30 px-2 py-0.5 rounded bg-brand/10">
                      VOD
                    </span>
                    <div className="flex items-center gap-2 text-zinc-500 text-[11px] font-bold tracking-widest font-sans">
                      <Calendar className="h-3 w-3" />
                      {formatDateTime(video.published_at || video.created_at)}
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold uppercase text-white group-hover:text-brand transition-colors leading-tight">
                    {video.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

    </div>
  );
}
