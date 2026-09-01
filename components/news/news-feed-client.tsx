"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDateTime } from "@/lib/utils";
import { ArrowRight, Calendar, Tag, Plus, CheckCircle2, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  content: string;
  thumbnail_url: string | null;
  published_at: string | null;
  created_at: string;
}

interface NewsFeedClientProps {
  initialNews: NewsArticle[];
}

const ITEMS_PER_PAGE = 5;

export function NewsFeedClient({ initialNews }: NewsFeedClientProps) {
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const totalCount = initialNews.length;
  const visibleNews = initialNews.slice(0, visibleCount);
  const hasMore = visibleCount < totalCount;

  const handleLoadMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + ITEMS_PER_PAGE, totalCount));
      setIsLoadingMore(false);
    }, 250);
  };

  if (initialNews.length === 0) {
    return (
      <div className="text-center py-20 border border-zinc-900 bg-zinc-950/40 rounded-2xl">
        <Newspaper className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
        <p className="text-zinc-500 font-sans text-lg">No news articles published yet.</p>
      </div>
    );
  }

  const heroArticle = visibleNews[0];
  const sideAndGridArticles = visibleNews.slice(1);

  return (
    <div className="space-y-12 font-sans">
      {/* 1. Hero & Featured Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Hero Card (Index 0) */}
        <Link
          href={`/news/${heroArticle.slug}`}
          className="lg:col-span-2 group cursor-pointer animate-fade-in-up flex flex-col w-full"
        >
          <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 group-hover:border-brand/50 transition-all rounded-xl shadow-lg">
            <img
              src={
                heroArticle.thumbnail_url ||
                "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"
              }
              alt={heroArticle.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent opacity-90" />

            <div className="absolute bottom-0 left-0 p-6 sm:p-10 w-full transform transition-transform duration-500 group-hover:-translate-y-2">
              <div className="flex items-center gap-4 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand text-white text-xs font-bold tracking-widest uppercase rounded shadow-[0_0_15px_rgba(230,57,70,0.5)] font-mono">
                  <Tag className="h-3 w-3" /> FEATURED
                </span>
                <p suppressHydrationWarning className="text-zinc-300 font-sans flex items-center gap-2 text-xs font-bold tracking-widest">
                  <Calendar className="h-3 w-3" />{" "}
                  {formatDateTime(heroArticle.published_at || heroArticle.created_at)}
                </p>
              </div>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold uppercase text-white mb-3 leading-tight group-hover:text-brand transition-colors drop-shadow-md">
                {heroArticle.title}
              </h2>
              <p className="text-zinc-300 font-sans max-w-2xl line-clamp-2 sm:line-clamp-3 text-sm sm:text-base opacity-90">
                {heroArticle.content}
              </p>
              <div className="mt-5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold uppercase text-brand group-hover:text-white transition-colors">
                Read Full Story{" "}
                <ArrowRight className="h-4 w-4 group-hover:translate-x-2 transition-transform" />
              </div>
            </div>
          </div>
        </Link>

        {/* Side Stacked Cards (Indices 1 and 2 if available) */}
        <div className="flex flex-col gap-6 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
          {sideAndGridArticles.slice(0, 2).map((item) => (
            <Link
              href={`/news/${item.slug}`}
              key={item.id}
              className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block"
            >
              <div className="aspect-video relative overflow-hidden bg-zinc-900">
                <img
                  src={
                    item.thumbnail_url ||
                    "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"
                  }
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded font-mono">
                  NEWS
                </span>
              </div>

              <div className="flex-1 flex flex-col p-5">
                <p suppressHydrationWarning className="text-zinc-500 text-[11px] font-bold tracking-widest font-sans flex items-center gap-1.5 uppercase mb-2">
                  <Calendar className="h-3 w-3" />
                  {formatDateTime(item.published_at || item.created_at)}
                </p>
                <h3 className="text-lg font-bold uppercase text-white mb-2 group-hover:text-brand transition-colors leading-tight line-clamp-2">
                  {item.title}
                </h3>
                <p className="text-zinc-400 font-sans text-xs line-clamp-2 flex-1 mb-3">
                  {item.content}
                </p>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-300 group-hover:text-brand transition-colors mt-auto">
                  Read More <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 2. Grid for remaining visible articles (Indices 3 onwards) */}
      {sideAndGridArticles.length > 2 && (
        <div className="space-y-6 pt-4 border-t border-zinc-900/60 animate-fade-in-up">
          <h3 className="text-lg sm:text-xl font-bold uppercase text-zinc-400 tracking-widest">
            More Stories
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sideAndGridArticles.slice(2).map((item) => (
              <Link
                href={`/news/${item.slug}`}
                key={item.id}
                className="group cursor-pointer flex flex-col h-full bg-zinc-950/50 backdrop-blur-sm border border-zinc-900 hover:border-brand/30 rounded-xl overflow-hidden transition-all hover:shadow-[0_0_20px_rgba(230,57,70,0.1)] hover:-translate-y-1 block"
              >
                <div className="aspect-video relative overflow-hidden bg-zinc-900">
                  <img
                    src={
                      item.thumbnail_url ||
                      "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"
                    }
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <span className="absolute top-4 left-4 inline-flex items-center px-2.5 py-0.5 bg-brand text-white text-[10px] font-bold tracking-widest uppercase rounded font-mono">
                    NEWS
                  </span>
                </div>

                <div className="flex-1 flex flex-col p-5">
                  <p suppressHydrationWarning className="text-zinc-500 text-[11px] font-bold tracking-widest font-sans flex items-center gap-1.5 uppercase mb-2">
                    <Calendar className="h-3 w-3" />
                    {formatDateTime(item.published_at || item.created_at)}
                  </p>
                  <h3 className="text-lg font-bold uppercase text-white mb-2 group-hover:text-brand transition-colors leading-tight line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-zinc-400 font-sans text-xs line-clamp-2 flex-1 mb-3">
                    {item.content}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-zinc-300 group-hover:text-brand transition-colors mt-auto">
                    Read More <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 3. Load More / Pagination Bar */}
      <div className="pt-8 border-t border-zinc-900/80 flex flex-col items-center justify-center gap-3">
        <p className="text-xs text-zinc-500 font-mono">
          Showing <strong className="text-white">{Math.min(visibleCount, totalCount)}</strong> of{" "}
          <strong className="text-white">{totalCount}</strong> stories
        </p>

        {hasMore ? (
          <Button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="px-8 py-5 bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-brand/20 transition-all hover:scale-105 gap-2"
          >
            {isLoadingMore ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Loading Stories...
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Plus className="h-4 w-4" /> Load More News (+5)
              </span>
            )}
          </Button>
        ) : (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-400 font-mono">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>You&apos;ve reached the end of all published stories</span>
          </div>
        )}
      </div>
    </div>
  );
}
