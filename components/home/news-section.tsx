import Link from "next/link";
import Image from "next/image";
import { formatDateTime } from "@/lib/utils";

interface NewsItem {
  id: string;
  slug: string;
  thumbnail_url: string | null;
  published_at: string | null;
  created_at: string;
  title: string;
  content: string;
}

interface NewsSectionProps {
  latestNews: NewsItem[];
}

export function NewsSection({ latestNews }: NewsSectionProps) {
  return (
    <section className="py-24 px-4 bg-[#050505] border-t border-zinc-900/50 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(230,0,40,0.05),transparent)] pointer-events-none"></div>
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12">
          <div>
            <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">Headlines</h2>
            <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">Latest News</h3>
          </div>
          <Link href="/news" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
            View All News
            <svg className="h-4 w-4 group-hover:translate-x-1 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {latestNews.map((item) => (
            <Link href={`/news/${item.slug}`} key={item.id} className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block relative">
              <div className="aspect-video relative overflow-hidden bg-zinc-900">
                <Image
                  src={item.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}
                  alt={item.title}
                  fill
                  unoptimized
                  loading="lazy"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 400px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded shadow-[0_0_10px_rgba(230,57,70,0.5)]">
                  NEWS
                </span>
              </div>
              
              <div className="flex-1 flex flex-col p-5">
                <div className="flex items-center gap-3 mb-3">
                  <p className="text-zinc-500 text-[11px] font-bold tracking-widest font-sans flex items-center gap-1.5 uppercase">
                    {/* Calendar icon */}
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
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
                  Read More
                  <svg className="h-3 w-3 group-hover:translate-x-1 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
