"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Sparkles, Gamepad2, Heart } from "lucide-react";
import { OverlayBackground } from "./overlay-background";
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
      className="absolute inset-0 w-[2560px] h-[1600px] flex flex-col items-center justify-between p-24 overflow-hidden bg-black text-white font-sans select-none"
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
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" />

      {/* Center Layout: Big Tournament Name, Stacked Words, and Subtitle */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center text-center my-auto">
        
        {/* Tournament Name Badge */}
        <div data-anim="fade-in" className="flex items-center gap-6 bg-zinc-950/80 backdrop-blur-2xl border border-zinc-800/80 px-12 py-6 rounded-3xl mb-16 shadow-[0_20px_50px_rgba(0,0,0,0.9)]">
          <Gamepad2 className="h-12 w-12 text-[var(--theme-primary)] animate-pulse" />
          <span className="text-[var(--theme-primary)] font-black uppercase tracking-widest text-4xl">
            {tournament?.name || "Tournament Broadcast"}
          </span>
        </div>

        {/* Stream Starting Soon Title */}
        <h1 className="text-9xl md:text-[135px] font-black uppercase tracking-tighter flex gap-x-8 flex-wrap justify-center py-2 [perspective:1000px] mb-10 leading-none">
          <span className="stream-start-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">STREAM</span>
          <span className="stream-start-word inline-block text-transparent bg-clip-text bg-gradient-to-r from-zinc-200 via-zinc-400 to-zinc-600">STARTING</span>
          <span className="stream-start-word inline-block text-[var(--theme-primary)] drop-shadow-[0_0_40px_var(--theme-glow)]">SOON</span>
        </h1>

        {/* Subtitle */}
        <p data-anim="slide-up" className="text-4xl text-zinc-400 mt-4 font-semibold uppercase tracking-widest max-w-6xl leading-relaxed">
          Get ready! The combatants are gearing up for battle on the battlefield.
        </p>
      </div>

      {/* Footer Social Media Handles */}
      <div className="relative z-10 w-full flex flex-col items-center gap-6 mt-4 mb-4">
        <div className="flex items-center gap-4 text-zinc-500 font-extrabold uppercase tracking-widest text-xl">
          <Heart className="h-6 w-6 text-[var(--theme-primary)] fill-[var(--theme-primary)] animate-pulse" />
          <span>FOLLOW SKULLBREAKER TOURNAMENTS</span>
        </div>

        {/* Social Pillars */}
        <div className="flex justify-center gap-8">
          <motion.a 
            href="https://www.instagram.com/skullbreakerrv"
            target="_blank"
            whileHover={{ scale: 1.05, y: -6 }}
            whileTap={{ scale: 0.98 }}
            className="social-pill flex items-center gap-4 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-8 py-4.5 rounded-2xl transition-colors cursor-pointer text-2xl font-bold shadow-2xl"
          >
            <svg className="h-8 w-8 text-[#E1306C]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            <span className="text-zinc-300">@skullbreakerrv</span>
          </motion.a>

          <motion.a 
            href="https://www.youtube.com/@5kullBreaker"
            target="_blank"
            whileHover={{ scale: 1.05, y: -6 }}
            whileTap={{ scale: 0.98 }}
            className="social-pill flex items-center gap-4 bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-zinc-700 px-8 py-4.5 rounded-2xl transition-colors cursor-pointer text-2xl font-bold shadow-2xl"
          >
            <svg className="h-8 w-8 text-[#FF0000]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
            <span className="text-zinc-300">@5kullBreaker</span>
          </motion.a>
        </div>
      </div>
    </div>
  );
}
