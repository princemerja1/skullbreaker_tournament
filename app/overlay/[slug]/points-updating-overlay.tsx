"use client";

import { useRef } from "react";
import { Sparkles, RefreshCw, Trophy } from "lucide-react";
import { branding } from "@/config/branding";
import { OverlayBackground } from "./overlay-background";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function PointsUpdatingOverlay({ 
  data, 
  bg = "transparent", 
  overlayStyle = "modern" 
}: { 
  data: any; 
  bg?: string; 
  overlayStyle?: "modern" | "classic" 
}) {
  const { tournament } = data || {};
  const containerRef = useRef<HTMLDivElement>(null);

  // GSAP 3D Entrance & Ambient Floating Animations
  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    gsap.set("[data-anim='fade-in']", { autoAlpha: 0 });
    gsap.set("[data-anim='slide-up']", { autoAlpha: 0, yPercent: 40 });
    gsap.set(".points-word", { autoAlpha: 0, y: 140, rotateX: -70 });
    gsap.set(".sub-text", { autoAlpha: 0, scale: 0.85, y: 30 });

    tl.to("[data-anim='fade-in']", { autoAlpha: 1, duration: 1 })
      .to(".points-word", { 
        autoAlpha: 1, 
        y: 0, 
        rotateX: 0, 
        stagger: 0.12, 
        duration: 1.0, 
        ease: "back.out(1.4)" 
      }, "-=0.6")
      .to(".sub-text", {
        autoAlpha: 1,
        scale: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out"
      }, "-=0.4")
      .to("[data-anim='slide-up']", { autoAlpha: 1, yPercent: 0, duration: 0.8 }, "-=0.3");

    // Continuous floating ambient background orbs
    gsap.to(".top-glow-orb", {
      xPercent: -12,
      yPercent: 18,
      duration: 7,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    gsap.to(".bottom-glow-orb", {
      xPercent: 12,
      yPercent: -18,
      duration: 8,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    // Continuous spinner rotation
    gsap.to(".updating-spinner", {
      rotate: 360,
      duration: 3,
      repeat: -1,
      ease: "none"
    });

  }, { scope: containerRef, dependencies: [] });

  return (
    <div 
      ref={containerRef} 
      className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] flex flex-col items-center justify-between p-14 overflow-hidden bg-transparent text-white font-sans select-none m-0 border-0"
    >
      <OverlayBackground type={bg} />

      {/* Main Content Area */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-between my-auto">
        
        {/* Top Header: Tournament Badge */}
        <div className="w-full flex justify-center pt-2">
          <div data-anim="fade-in" className="flex items-center gap-5 bg-zinc-950/70 backdrop-blur-2xl border border-white/15 px-10 py-4 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/5 pointer-events-none" />
            <Trophy className="h-9 w-9 text-[var(--theme-primary)] animate-pulse" />
            <span className="text-[var(--theme-primary)] font-black uppercase tracking-widest text-3xl font-oswald drop-shadow-[0_0_20px_var(--theme-glow)]">
              {tournament?.name || "Tournament Broadcast"}
            </span>
          </div>
        </div>

        {/* Center Hype Text: POINTS ARE UPDATING */}
        <div className="w-full flex flex-col items-center justify-center text-center my-auto py-8">
          
          {/* Animated Spinner & Status Badge */}
          <div data-anim="fade-in" className="inline-flex items-center gap-4 bg-red-950/60 border border-red-500/40 px-7 py-3 rounded-full mb-8 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
            <RefreshCw className="updating-spinner h-7 w-7 text-red-400" />
            <span className="text-red-400 font-extrabold uppercase tracking-widest text-xl font-mono">
              Calculating Match Scores
            </span>
          </div>

          {/* 3D Stagger Title */}
          <div className="flex flex-wrap justify-center items-center gap-6 font-oswald text-[108px] font-black uppercase leading-none tracking-tight drop-shadow-[0_25px_50px_rgba(0,0,0,0.9)] perspective-1000">
            <span className="points-word text-white">POINTS</span>
            <span className="points-word text-[var(--theme-primary)] drop-shadow-[0_0_35px_var(--theme-glow)]">ARE</span>
            <span className="points-word text-white">UPDATING</span>
          </div>

          {/* Subtitle */}
          <p className="sub-text mt-8 text-zinc-300 text-2xl max-w-3xl font-sans tracking-wide leading-relaxed font-semibold">
            Official match standings and leaderboard placement points are being processed. Stand by for updated rankings!
          </p>

        </div>

        {/* Bottom Bar: Live Broadcast Footer */}
        <div data-anim="slide-up" className="w-full flex items-center justify-between border-t border-white/10 pt-8 pb-4">
          <div className="flex items-center gap-4">
            <div className="h-4 w-4 rounded-full bg-red-500 animate-ping" />
            <span className="font-oswald text-2xl font-bold uppercase tracking-widest text-zinc-400">
              Live Tournament Broadcast
            </span>
          </div>

          <div className="flex items-center gap-3 bg-zinc-900/80 border border-zinc-800 px-6 py-3 rounded-xl font-mono text-zinc-400 text-xl font-bold">
            {tournament?.organizations?.logo_url ? (
              <img src={tournament.organizations.logo_url} alt="Org Logo" className="h-7 w-7 object-contain rounded" />
            ) : (
              <Sparkles className="h-6 w-6 text-yellow-500" />
            )}
            <span>{tournament?.organizations?.name ? `${tournament.organizations.name} System` : `${branding.appName} System`}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
