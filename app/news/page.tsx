import Link from "next/link";
import { ArrowRight, Calendar, Tag } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

import { getNews } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const newsItems = await getNews();

  return (
    <div className="min-h-screen bg-black pt-24 pb-24 px-4">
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Featured/Latest News (Takes up 2 columns on desktop) */}
            <div className="lg:col-span-2 group cursor-pointer animate-fade-in-up">
            <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-colors">
              <div 
                className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                style={{ backgroundImage: `url(${newsItems[0].image})` }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              
              <div className="absolute bottom-0 left-0 p-6 sm:p-10 w-full">
                <div className="flex items-center gap-4 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand text-white text-xs font-bold tracking-widest uppercase">
                    <Tag className="h-3 w-3" /> NEWS
                  </span>
                  <p className="text-zinc-300 font-sans flex items-center gap-2 text-xs font-bold tracking-widest">
                    <Calendar className="h-3 w-3" /> {formatDateTime(newsItems[0].published_at || newsItems[0].created_at)}
                  </p>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold uppercase text-white mb-4 leading-tight group-hover:text-brand transition-colors">
                  {newsItems[0].title}
                </h2>
                <p className="text-zinc-300 font-sans max-w-2xl line-clamp-2 sm:line-clamp-none">
                  {newsItems[0].content}
                </p>
              </div>
            </div>
          </div>

          {/* Side column for other news */}
          <div className="flex flex-col gap-8 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
            {newsItems.slice(1).map((item) => (
              <div key={item.id} className="group cursor-pointer flex flex-col h-full">
                <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-colors mb-4">
                  <div 
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                    style={{ backgroundImage: `url(${item.image})` }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                </div>
                
                <div className="flex-1 flex flex-col">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-brand text-xs font-bold tracking-widest uppercase">
                      NEWS
                    </span>
                    <p className="text-zinc-500 text-xs font-bold tracking-widest font-sans flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDateTime(item.published_at || item.created_at)}
                    </p>
                  </div>
                  <h3 className="text-2xl font-bold uppercase text-white mb-3 group-hover:text-brand transition-colors leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-zinc-400 font-sans text-sm line-clamp-2 flex-1">
                    {item.content}
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-sm font-bold uppercase text-zinc-300 group-hover:text-white transition-colors">
                    Read More <ArrowRight className="h-4 w-4 group-hover:translate-x-1 group-hover:text-brand transition-all" />
                  </div>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
