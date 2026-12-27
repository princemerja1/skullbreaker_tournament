"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Sparkles, Gamepad2, Heart } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
import { OverlayBrandLogo } from "@/components/brand/app-logo";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function StreamStartOverlay({ data, round, bg = "transparent", overlayStyle = "modern" }: { data: any; round?: string; bg?: string; overlayStyle?: "modern" | "classic" }) {
  const { tournament } = data;
  const containerRef = useRef<HTMLDivElement>(null);

  // Entry Animations using GSAP
  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    gsap.set("[data-anim='fade-in']", { autoAlpha: 0 });
    gsap.set("[data-anim='slide-up']", { autoAlpha: 0, yPercent: 40 });
    gsap.set(".stream-start-word", { autoAlpha: 0, y: 120, rotateX: -60 });
    gsap.set(".social-pill", { autoAlpha: 0, scale: 0.7, y: 30 });

    tl.to("[data-anim='fade-in']", { autoAlpha: 1, duration: 1 })
      .to(".stream-start-word", { 
        autoAlpha: 1, 
        y: 0, 
        rotateX: 0, 
        stagger: 0.15, 
        duration: 0.9, 
        ease: "back.out(1.3)" 
      }, "-=0.6")
      .to("[data-anim='slide-up']", { autoAlpha: 1, yPercent: 0, duration: 0.8 }, "-=0.4")
      .to(".social-pill", {
        autoAlpha: 1,
        scale: 1,
        y: 0,
        stagger: 0.08,
        duration: 0.6,
        ease: "back.out(1.4)"
      }, "-=0.3");

    // Continuous floating / breathing animations
    gsap.to(".top-glow-orb", {
      xPercent: -10,
      yPercent: 15,
      duration: 8,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

    gsap.to(".bottom-glow-orb", {
      xPercent: 10,
      yPercent: -15,
      duration: 9,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });

  }, { scope: containerRef, dependencies: [] });

  return (
    <div 
      ref={containerRef} 
      className="relative w-[1920px] h-[1080px] min-w-[1920px] max-w-[1920px] min-h-[1080px] max-h-[1080px] flex flex-col items-center justify-between p-12 overflow-hidden bg-transparent text-white font-sans select-none m-0 border-0"
    >
      <OverlayBackground type={bg} />

      {/* Background Glowing Ambient Orbs */}
      <div 
        className="top-glow-orb absolute -top-40 -right-40 w-[1100px] h-[1100px] rounded-full blur-[200px] opacity-45 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-primary) 0%, transparent 70%)` }}
      />
      <div 
        className="bottom-glow-orb absolute -bottom-40 -left-40 w-[1000px] h-[1000px] rounded-full blur-[180px] opacity-50 mix-blend-screen pointer-events-none"
        style={{ background: `radial-gradient(circle, var(--theme-accent) 0%, transparent 70%)` }}
      />

      {/* Grid structure overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" />

      {/* Content Wrapper fitted for 1920x1080 */}
      <div className="relative z-10 w-[1680px] max-w-full mx-auto h-full flex flex-col items-center justify-between my-auto">
        
        {/* Center Layout: Big Tournament Name, Stacked Words, and Subtitle */}
        <div className="w-full flex flex-col items-center justify-center text-center my-auto pt-6">
          
          {/* Glassmorphic Tournament Name Badge */}
          <div data-anim="fade-in" className="flex items-center gap-6 bg-zinc-950/40 backdrop-blur-2xl border border-white/15 px-10 py-5 rounded-3xl mb-12 shadow-[0_20px_50px_rgba(0,0,0,0.7)] relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 via-transparent to-white/5 pointer-events-none" />
            <OverlayBrandLogo
              orgLogoUrl={tournament?.organizations?.logo_url}
              orgName={tournament?.organizations?.name}
              imgClassName="h-12 max-w-[180px] object-contain filter drop-shadow-[0_0_15px_rgba(0,0,0,0.8)]"
            />
            <span className="text-[var(--theme-primary)] font-black uppercase tracking-widest text-3xl drop-shadow-[0_0_15px_var(--theme-glow)]">
              {tournament?.name || "Tournament Broadcast"}
            </span>
          </div>

          {/* Stream Starting Soon Title */}
          <h1 className="text-8xl font-black uppercase tracking-tighter flex gap-x-8 flex-wrap justify-center py-2 [perspective:1000px] mb-8 leading-none">
            <span className="stream-start-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400 drop-shadow-2xl">STREAM</span>
            <span className="stream-start-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-600 drop-shadow-2xl">STARTING</span>
            <span className="stream-start-word inline-block text-[var(--theme-primary)] drop-shadow-[0_0_50px_var(--theme-glow)]">SOON</span>
          </h1>

          {/* Subtitle in Glass Card */}
          <div data-anim="slide-up" className="bg-zinc-950/30 backdrop-blur-xl border border-white/10 px-8 py-5 rounded-3xl w-full shadow-[0_15px_40px_rgba(0,0,0,0.5)] relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <p className="text-3xl text-zinc-300 font-semibold uppercase tracking-widest leading-relaxed">
              Get ready! The combatants are gearing up for battle on the battlefield.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
