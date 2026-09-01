import Link from "next/link";
import Image from "next/image";

interface LiveActionSectionProps {
  liveVideoId: string;
  isLiveActive: boolean;
  liveStreamUrl: string;
}

export function LiveActionSection({
  liveVideoId,
  isLiveActive,
  liveStreamUrl,
}: LiveActionSectionProps) {
  return (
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
        
        <Link href={liveStreamUrl || "#"} target="_blank" className="block aspect-video w-full rounded-xl overflow-hidden border border-zinc-800 shadow-[0_0_50px_-12px_rgba(230,0,40,0.3)] bg-black group relative cursor-pointer">
          <Image
            src={`https://img.youtube.com/vi/${liveVideoId}/maxresdefault.jpg`}
            alt="Live stream thumbnail"
            fill
            unoptimized
            loading="lazy"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(max-width: 1024px) 100vw, 1024px"
          />
          <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
          
          <div className="absolute inset-0 flex items-center justify-center">
            <div className={`h-20 w-20 rounded-full ${isLiveActive ? 'bg-red-600/90 shadow-[0_0_30px_rgba(230,0,40,0.6)]' : 'bg-brand/90 shadow-[0_0_30px_rgba(230,57,70,0.6)]'} flex items-center justify-center group-hover:scale-110 transition-transform`}>
              {/* Play icon - inline SVG replaces lucide-react Play */}
              <svg className="h-8 w-8 text-white ml-2" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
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
  );
}
