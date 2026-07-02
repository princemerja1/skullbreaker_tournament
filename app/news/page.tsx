import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, Tag } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

import { getNews } from "@/lib/content";

export const metadata: Metadata = {
  title: "Latest News & Esports Updates | SkullBreaker Esports",
  description:
    "Stay up to date with the latest roster moves, tournament announcements, and organizational updates from SkullBreaker Esports (SB).",
  alternates: {
    canonical: "/news",
  },
};

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const newsItems = await getNews();

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-16 border-b border-zinc-900 pb-8 animate-fade-in-up">
          <h1 className="text-6xl md:text-8xl font-bold uppercase tracking-wider text-white mb-4">
            Latest <span className="text-brand">News</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl text-lg">
            Stay up to date with the latest roster moves, tournament announcements, and organizational updates from SkullBreaker.
          </p>
        </div>
        {newsItems.length === 0 ? (
          <p className="text-center text-zinc-500 font-sans py-20">No news articles published yet.</p>
        ) : (
          <div className="space-y-12">
            {/* Top Featured Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {newsItems.length >= 4 ? (
                <>
                  {/* Left Column: Featured Card + 2 side-by-side cards below it */}
                  <div className="lg:col-span-2 flex flex-col gap-8">
                    <Link href={`/news/${newsItems[0].slug}`} className="group cursor-pointer animate-fade-in-up flex flex-col w-full">
                      <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-all rounded-xl shadow-lg">
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                          style={{ backgroundImage: `url('${newsItems[0].thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent opacity-90" />
                        
                        <div className="absolute bottom-0 left-0 p-6 sm:p-10 w-full transform transition-transform duration-500 group-hover:-translate-y-2">
                          <div className="flex items-center gap-4 mb-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand text-white text-xs font-bold tracking-widest uppercase rounded shadow-[0_0_15px_rgba(230,57,70,0.5)]">
                              <Tag className="h-3 w-3" /> NEWS
                            </span>
                            <p className="text-zinc-300 font-sans flex items-center gap-2 text-xs font-bold tracking-widest">
                              <Calendar className="h-3 w-3" /> {formatDateTime(newsItems[0].published_at || newsItems[0].created_at)}
                            </p>
                          </div>
                          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold uppercase text-white mb-4 leading-tight group-hover:text-brand transition-colors drop-shadow-md">
                            {newsItems[0].title}
                          </h2>
                          <p className="text-zinc-300 font-sans max-w-2xl line-clamp-3 text-base sm:text-lg opacity-90">
                            {newsItems[0].content}
                          </p>
                          <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase text-brand group-hover:text-white transition-colors">
                            Read Full Story <ArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform" />
                          </div>
                        </div>
                      </div>
                    </Link>

                    {/* Sub-cards side-by-side (Indices 1 and 2) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {newsItems.slice(1, 3).map((item) => (
                        <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block">
                          <div className="aspect-video relative overflow-hidden bg-zinc-900">
                            <div 
                              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                              style={{ backgroundImage: `url('${item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                            <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded">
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
                            <h3 className="text-xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight line-clamp-2">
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

                  {/* Right Column: Stacked cards (Indices 3 and 4) */}
                  <div className="flex flex-col gap-6 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
                    {newsItems.slice(3, 5).map((item) => (
                      <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block">
                        <div className="aspect-video relative overflow-hidden bg-zinc-900">
                          <div 
                            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                            style={{ backgroundImage: `url('${item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded">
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
                          <h3 className="text-xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight line-clamp-2">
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
                </>
              ) : (
                <>
                  {/* Standard < 4 Items Layout */}
                  <Link href={`/news/${newsItems[0].slug}`} className="lg:col-span-2 group cursor-pointer animate-fade-in-up flex flex-col block">
                    <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-all rounded-xl shadow-lg">
                      <div 
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                        style={{ backgroundImage: `url('${newsItems[0].thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent opacity-90" />
                      
                      <div className="absolute bottom-0 left-0 p-6 sm:p-10 w-full transform transition-transform duration-500 group-hover:-translate-y-2">
                        <div className="flex items-center gap-4 mb-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand text-white text-xs font-bold tracking-widest uppercase rounded shadow-[0_0_15px_rgba(230,57,70,0.5)]">
                            <Tag className="h-3 w-3" /> NEWS
                          </span>
                          <p className="text-zinc-300 font-sans flex items-center gap-2 text-xs font-bold tracking-widest">
                            <Calendar className="h-3 w-3" /> {formatDateTime(newsItems[0].published_at || newsItems[0].created_at)}
                          </p>
                        </div>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold uppercase text-white mb-4 leading-tight group-hover:text-brand transition-colors drop-shadow-md">
                          {newsItems[0].title}
                        </h2>
                        <p className="text-zinc-300 font-sans max-w-2xl line-clamp-3 text-base sm:text-lg opacity-90">
                          {newsItems[0].content}
                        </p>
                        <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold uppercase text-brand group-hover:text-white transition-colors">
                          Read Full Story <ArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </Link>

                  {/* Side column stacked (Indices 1 and 2) */}
                  {newsItems.length > 1 && (
                    <div className="flex flex-col gap-6 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
                      {newsItems.slice(1, 3).map((item) => (
                        <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block">
                          <div className="aspect-video relative overflow-hidden bg-zinc-900">
                            <div 
                              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                              style={{ backgroundImage: `url('${item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                            <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded">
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
                            <h3 className="text-xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight line-clamp-2">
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
                  )}
                </>
              )}
            </div>

            {/* Remaining News Section (indices 5 onwards if length >= 4, else indices 3 onwards) */}
            {((newsItems.length >= 4 && newsItems.length > 5) || (newsItems.length < 4 && newsItems.length > 3)) && (
              <div className="space-y-6 pt-6 border-t border-zinc-900/60 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
                <h3 className="text-xl font-bold uppercase text-zinc-400 tracking-widest">More Stories</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {newsItems.slice(newsItems.length >= 4 ? 5 : 3).map((item) => (
                    <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block">
                      <div className="aspect-video relative overflow-hidden bg-zinc-900">
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                          style={{ backgroundImage: `url('${item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded">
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
                        <h3 className="text-xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight line-clamp-2">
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
