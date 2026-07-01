export function OverlayBackground({ type }: { type: string }) {
  if (type === "blurred") {
    return (
      <div className="absolute inset-0 z-0 bg-black/60 backdrop-blur-3xl" />
    );
  }

  if (type === "animated") {
    return (
      <div className="absolute inset-0 z-0 bg-[#0a0a0a] overflow-hidden">
        {/* Animated Orbs */}
        <div className="absolute top-[-20%] left-[-10%] w-[1000px] h-[1000px] rounded-full blur-[150px] animate-[pulse_8s_ease-in-out_infinite]" style={{ backgroundColor: 'var(--theme-bg-opacity)' }} />
        <div className="absolute bottom-[-20%] right-[-10%] w-[1200px] h-[1200px] rounded-full blur-[150px] animate-[pulse_12s_ease-in-out_infinite_reverse]" style={{ backgroundColor: 'var(--theme-bg-opacity)' }} />
        <div className="absolute top-[30%] left-[40%] w-[800px] h-[800px] rounded-full blur-[120px] animate-[ping_10s_ease-in-out_infinite]" style={{ backgroundColor: 'var(--theme-glow-light)' }} />
        {/* Overlay Grid */}
        <div className="absolute inset-0 bg-[url('https://transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay" />
      </div>
    );
  }

  // Default transparent (but keep the themed radial glow we currently have)
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-transparent">
       <div className="absolute top-0 inset-x-0 h-[600px] blur-[120px]" style={{ backgroundImage: 'radial-gradient(ellipse at top, var(--theme-bg-radial), transparent 70%)' }} />
    </div>
  );
}
