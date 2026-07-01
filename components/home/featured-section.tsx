import Link from "next/link";
import { ArrowRight, Trophy, Users, Play } from "lucide-react";

export function FeaturedSection() {
  return (
    <section className="py-24 px-4 relative">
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
  );
}
