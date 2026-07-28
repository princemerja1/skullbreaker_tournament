import { AnimatedBgOverlay } from "./animated-bg-overlay";

export function OverlayBackground({ type }: { type: string }) {
  if (type === "blurred") {
    return (
      <div className="absolute inset-0 z-0 bg-black/70 backdrop-blur-3xl overflow-hidden pointer-events-none">
        {/* Background Ambient Glow Orbs */}
        <div 
          className="top-glow-orb absolute -top-40 -right-40 w-[1400px] h-[1400px] rounded-full blur-[220px] opacity-40 mix-blend-screen pointer-events-none"
          style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
        />
        <div 
          className="bottom-glow-orb absolute -bottom-40 -left-40 w-[1300px] h-[1300px] rounded-full blur-[200px] opacity-40 mix-blend-screen pointer-events-none"
          style={{ background: `radial-gradient(circle, var(--theme-accent) 0%, transparent 70%)` }}
        />
        {/* High-tech Grid Overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      </div>
    );
  }

  if (type === "solid-animated" || type === "solid" || type === "solid_animated") {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#040407]">
        <AnimatedBgOverlay bg={type} />
        {/* Ambient Orbs & High-tech Grid */}
        <div 
          className="top-glow-orb absolute -top-40 -right-40 w-[1400px] h-[1400px] rounded-full blur-[220px] opacity-40 mix-blend-screen pointer-events-none"
          style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      </div>
    );
  }

  if (type === "animated" || type === "gsap-motion") {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden">
        <AnimatedBgOverlay bg={type} />
        {/* Ambient Orbs & High-tech Grid */}
        <div 
          className="top-glow-orb absolute -top-40 -right-40 w-[1400px] h-[1400px] rounded-full blur-[220px] opacity-40 mix-blend-screen pointer-events-none"
          style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
      </div>
    );
  }

  // Default transparent (with themed top radial glow, ambient glow orbs & high-tech grid)
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-transparent">
      {/* Background Ambient Glow Orbs */}
      <div 
        className="top-glow-orb absolute -top-40 -right-40 w-[1400px] h-[1400px] rounded-full blur-[220px] opacity-40 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
      />
      <div 
        className="bottom-glow-orb absolute -bottom-40 -left-40 w-[1300px] h-[1300px] rounded-full blur-[200px] opacity-40 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-accent) 0%, transparent 70%)` }}
      />
      <div className="absolute top-0 inset-x-0 h-[600px] blur-[120px]" style={{ backgroundImage: 'radial-gradient(ellipse at top, var(--theme-bg-radial), transparent 70%)' }} />
      {/* High-tech Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />
    </div>
  );
}
