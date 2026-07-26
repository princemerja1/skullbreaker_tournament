import { AnimatedBgOverlay } from "./animated-bg-overlay";

export function OverlayBackground({ type }: { type: string }) {
  if (type === "blurred") {
    return (
      <div className="absolute inset-0 z-0 bg-black/60 backdrop-blur-3xl" />
    );
  }

  if (type === "solid-animated" || type === "solid" || type === "solid_animated") {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#040407]">
        <AnimatedBgOverlay bg={type} />
      </div>
    );
  }

  if (type === "animated" || type === "gsap-motion") {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden">
        <AnimatedBgOverlay bg={type} />
      </div>
    );
  }

  // Default transparent (with themed top radial glow)
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-transparent">
       <div className="absolute top-0 inset-x-0 h-[600px] blur-[120px]" style={{ backgroundImage: 'radial-gradient(ellipse at top, var(--theme-bg-radial), transparent 70%)' }} />
    </div>
  );
}

