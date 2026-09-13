import type { Metadata } from "next";
import { getCachedNews } from "@/lib/cached-queries";
import { NewsFeedClient } from "@/components/news/news-feed-client";

export const metadata: Metadata = {
  title: "Latest News & Esports Updates | SkullBreaker Esports",
  description:
    "Stay up to date with the latest roster moves, tournament announcements, and organizational updates from SkullBreaker Esports (SB).",
  alternates: {
    canonical: "/news",
  },
};

export const revalidate = 86400; // 24 hours ISR cache with on-demand tag revalidation

export default async function NewsPage() {
  let newsItems: any[] = [];
  try {
    newsItems = await getCachedNews();
  } catch (err: any) {
    console.error("[news] Failed to fetch news during build:", err?.message || err);
  }

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="mb-12 sm:mb-16 border-b border-zinc-900 pb-8 animate-fade-in-up">
          <h1 className="text-4xl sm:text-6xl md:text-8xl font-black uppercase tracking-wider text-white mb-4">
            Latest <span className="text-brand">News</span>
          </h1>
          <p className="text-zinc-400 font-sans max-w-2xl text-sm sm:text-base md:text-lg">
            Stay up to date with the latest roster moves, tournament announcements, and organizational updates from SkullBreaker.
          </p>
        </div>

        <NewsFeedClient initialNews={newsItems as any} />
      </div>
    </div>
  );
}
