import { Metadata } from "next";
import { getContentBySlug } from "@/lib/content";
import { formatDateTime } from "@/lib/utils";
import { Calendar, ArrowLeft, Tag } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getContentBySlug(slug);

  if (!article || article.type !== "news") {
    return { title: "Article Not Found" };
  }

  return {
    title: `${article.title} | Skullbreaker Esports`,
    description: article.content ? article.content.substring(0, 160) : "",
    alternates: {
      canonical: `/news/${slug}`,
    },
  };
}

export const dynamic = "force-dynamic";

export default async function NewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getContentBySlug(slug);

  if (!article || article.type !== "news") {
    notFound();
  }

  return (
    <div className="min-h-screen pt-24 pb-24 px-4">
      <div className="max-w-4xl mx-auto">
        <Link 
          href="/news" 
          className="inline-flex items-center gap-2 text-zinc-400 hover:text-brand transition-colors mb-8 font-bold text-sm tracking-widest uppercase animate-fade-in-up"
        >
          <ArrowLeft className="h-4 w-4" /> Back to News
        </Link>

        <article className="animate-fade-in-up" style={{ animationDelay: "100ms" }}>
          <div className="flex items-center gap-4 mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand text-white text-xs font-bold tracking-widest uppercase rounded shadow-[0_0_15px_rgba(230,57,70,0.5)]">
              <Tag className="h-3 w-3" /> NEWS
            </span>
            <p className="text-zinc-400 font-sans flex items-center gap-2 text-sm font-bold tracking-widest">
              <Calendar className="h-4 w-4" /> {formatDateTime(article.published_at || article.created_at)}
            </p>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold uppercase tracking-wider text-white mb-8 leading-tight">
            {article.title}
          </h1>

          <div className="aspect-video relative overflow-hidden bg-zinc-900 border border-zinc-900 rounded-xl shadow-[0_0_30px_rgba(230,57,70,0.1)] mb-12">
            <div 
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${article.thumbnail_url || "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80"}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          </div>

          <div className="prose prose-invert prose-zinc max-w-none font-sans text-lg leading-relaxed text-zinc-300 whitespace-pre-wrap">
            {article.content}
          </div>
        </article>
      </div>
    </div>
  );
}
