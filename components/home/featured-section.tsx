import Link from "next/link";

export function FeaturedSection() {
  return (
    <section className="py-24 px-4 relative">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12">
          <div>
            <h2 className="text-sm font-sans font-bold text-brand tracking-[0.2em] mb-2 uppercase">CHARUSAT × SPOURAL</h2>
            <h3 className="text-4xl md:text-5xl font-bold uppercase text-white">Dominate Every Arena</h3>
          </div>
          <Link href="/tournaments" className="mt-4 md:mt-0 group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors uppercase text-sm font-bold tracking-wider">
            Explore Events
            <svg className="h-4 w-4 group-hover:translate-x-1 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-8 group">
            {/* Users icon */}
            <svg className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <h4 className="text-2xl font-bold uppercase text-white mb-3">Inter-Institute Battles</h4>
            <p className="text-zinc-400 text-sm leading-relaxed font-sans">
              Squads from across CHARUSAT institutes compete head-to-head in BGMI, Valorant, and Free Fire for campus glory at SPOURAL.
            </p>
          </div>
          <div className="glass-card p-8 group">
            {/* Trophy icon */}
            <svg className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            <h4 className="text-2xl font-bold uppercase text-white mb-3">Automated Brackets</h4>
            <p className="text-zinc-400 text-sm leading-relaxed font-sans">
              Multi-stage qualifiers, automated point calculations, MVP fragger tracking, and instant live standings after every match.
            </p>
          </div>
          <div className="glass-card p-8 group">
            {/* Play icon */}
            <svg className="h-10 w-10 text-brand mb-6 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            <h4 className="text-2xl font-bold uppercase text-white mb-3">Live Broadcasts</h4>
            <p className="text-zinc-400 text-sm leading-relaxed font-sans">
              Full-HD live stream production with real-time scoreboards, elimination feeds, and campus watch-party coverage.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
