"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export function AnimatedBgOverlay({ bg = "animated" }: { bg?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
  const radarSweepRef = useRef<HTMLDivElement>(null);
  const laserRef = useRef<HTMLDivElement>(null);
  const gridFloorRef = useRef<HTMLDivElement>(null);

  // GSAP Animations: 3D Grid floor motion, radar sweep, floating polygons, particle stream, laser beams
  useGSAP(
    () => {
      if (!containerRef.current) return;

      // 1. Endless 3D perspective grid floor motion
      if (gridFloorRef.current) {
        gsap.to(gridFloorRef.current, {
          backgroundPositionY: "80px",
          duration: 3,
          repeat: -1,
          ease: "none",
        });
      }

      // 2. GSAP 360-degree Radar Sweep Rotation
      if (radarSweepRef.current) {
        gsap.to(radarSweepRef.current, {
          rotation: 360,
          duration: 12,
          repeat: -1,
          ease: "none",
        });
      }

      // 3. Rotating Concentric Cyber Energy Rings
      const rings = containerRef.current.querySelectorAll(".gsap-cyber-ring");
      rings.forEach((ring, i) => {
        gsap.to(ring, {
          rotation: i % 2 === 0 ? 360 : -360,
          duration: 16 + i * 5,
          repeat: -1,
          ease: "none",
        });
      });

      // 4. Floating 3D Cyber Wireframe Polygons
      const polygons = containerRef.current.querySelectorAll(".gsap-wireframe-item");
      if (polygons.length > 0) {
        gsap.to(polygons, {
          y: "random(-40, 40)",
          x: "random(-25, 25)",
          rotationX: "random(-180, 180)",
          rotationY: "random(-180, 180)",
          duration: "random(5, 9)",
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.3,
        });
      }

      // 5. Pulsing Grid Intersection Nodes
      const nodes = containerRef.current.querySelectorAll(".gsap-grid-node");
      if (nodes.length > 0) {
        gsap.to(nodes, {
          scale: "random(0.7, 1.4)",
          opacity: "random(0.3, 1)",
          duration: "random(1.5, 3)",
          repeat: -1,
          yoyo: true,
          stagger: 0.2,
          ease: "power1.inOut",
        });
      }

      // 6. Horizontal High-Speed Laser Sweep Line
      if (laserRef.current) {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.5 });
        tl.fromTo(
          laserRef.current,
          { x: "-100%", opacity: 0 },
          {
            x: "220%",
            opacity: 0.9,
            duration: 3,
            ease: "power2.inOut",
          }
        ).to(laserRef.current, { opacity: 0, duration: 0.4 });
      }

      // 7. Floating Upward Cyber Particles Stream
      const particles = particlesRef.current?.querySelectorAll(".gsap-particle");
      if (particles && particles.length > 0) {
        particles.forEach((p) => {
          gsap.set(p, {
            x: gsap.utils.random(0, window.innerWidth || 1920),
            y: gsap.utils.random(0, window.innerHeight || 1080),
            scale: gsap.utils.random(0.3, 1.2),
            opacity: gsap.utils.random(0.2, 0.8),
          });

          gsap.to(p, {
            y: "-=380",
            x: "+=random(-80, 80)",
            opacity: 0,
            duration: gsap.utils.random(4, 9),
            repeat: -1,
            ease: "power1.out",
            delay: gsap.utils.random(0, 5),
            onRepeat: function () {
              gsap.set(p, {
                x: gsap.utils.random(0, window.innerWidth || 1920),
                y: (window.innerHeight || 1080) + 40,
                opacity: gsap.utils.random(0.2, 0.8),
              });
            },
          });
        });
      }
    },
    { scope: containerRef }
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-screen overflow-hidden bg-[#040407] text-white select-none m-0 p-0 border-0"
    >
      {/* ------------------------------------------------------------- */}
      {/* FRAMER MOTION LAYER: Morphing Neon Ambient Orbs & Halos       */}
      {/* ------------------------------------------------------------- */}

      {/* Top Left Neon Red / Crimson Ambient Orb */}
      <motion.div
        className="absolute -top-44 -left-44 w-[1050px] h-[1050px] rounded-full blur-[160px] pointer-events-none mix-blend-screen opacity-50"
        style={{
          background:
            "radial-gradient(circle, var(--theme-primary, #E60028) 0%, var(--theme-glow, rgba(230,0,40,0.35)) 45%, transparent 75%)",
        }}
        animate={{
          x: [0, 90, -50, 0],
          y: [0, 70, 110, 0],
          scale: [1, 1.18, 0.92, 1],
          opacity: [0.4, 0.65, 0.35, 0.4],
        }}
        transition={{
          duration: 16,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Bottom Right Cyan / Electric Blue Ambient Orb */}
      <motion.div
        className="absolute -bottom-52 -right-52 w-[1200px] h-[1200px] rounded-full blur-[170px] pointer-events-none mix-blend-screen opacity-40"
        style={{
          background:
            "radial-gradient(circle, var(--theme-accent, #0066FF) 0%, var(--theme-glow-light, rgba(0,102,255,0.3)) 50%, transparent 80%)",
        }}
        animate={{
          x: [0, -120, 70, 0],
          y: [0, -90, -50, 0],
          scale: [1, 1.25, 0.85, 1],
          opacity: [0.3, 0.55, 0.3, 0.3],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Center Cyber Purple Core Pulse */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[850px] rounded-full blur-[150px] pointer-events-none opacity-30"
        style={{
          background:
            "radial-gradient(circle, var(--theme-primary, #8B5CF6) 0%, transparent 70%)",
        }}
        animate={{
          scale: [0.85, 1.4, 0.85],
          opacity: [0.2, 0.45, 0.2],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* ------------------------------------------------------------- */}
      {/* 3D PERSPECTIVE CYBER GRID FLOOR & HORIZON                     */}
      {/* ------------------------------------------------------------- */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {/* 3D Perspective Grid Floor (Bottom Half) */}
        <div
          className="absolute bottom-0 inset-x-0 h-1/2 overflow-hidden"
          style={{ perspective: "600px" }}
        >
          <div
            ref={gridFloorRef}
            className="w-full h-[200%] absolute -top-1/2 origin-bottom opacity-25"
            style={{
              transform: "rotateX(68deg)",
              backgroundImage: `
                linear-gradient(to right, var(--theme-primary, #E60028) 1px, transparent 1px),
                linear-gradient(to bottom, var(--theme-primary, #E60028) 1px, transparent 1px)
              `,
              backgroundSize: "80px 80px",
            }}
          />
        </div>

        {/* 3D Perspective Grid Ceiling (Top Half) */}
        <div
          className="absolute top-0 inset-x-0 h-1/2 overflow-hidden"
          style={{ perspective: "600px" }}
        >
          <div
            className="w-full h-[200%] absolute -bottom-1/2 origin-top opacity-15"
            style={{
              transform: "rotateX(-68deg)",
              backgroundImage: `
                linear-gradient(to right, var(--theme-accent, #0066FF) 1px, transparent 1px),
                linear-gradient(to bottom, var(--theme-accent, #0066FF) 1px, transparent 1px)
              `,
              backgroundSize: "80px 80px",
            }}
          />
        </div>

        {/* Glowing Horizon Line Beam */}
        <div className="absolute top-1/2 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent shadow-[0_0_20px_#E60028] opacity-80" />

        {/* Ambient Hexagonal Overlay Grid */}
        <motion.div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `radial-gradient(var(--theme-primary, #E60028) 1px, transparent 0)`,
            backgroundSize: "35px 35px",
          }}
          animate={{
            opacity: [0.1, 0.22, 0.1],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Radial Vignette Fade */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,#040407_92%)]" />
      </div>

      {/* ------------------------------------------------------------- */}
      {/* GSAP LAYER: Rotational Energy Rings & Wireframe Geometry      */}
      {/* ------------------------------------------------------------- */}
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
        {/* Center Cyber Ring Group */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] flex items-center justify-center">
          {/* Ring 1 - Dashed Outer Ring */}
          <div className="gsap-cyber-ring absolute w-[680px] h-[680px] rounded-full border border-zinc-800/60 border-dashed opacity-50" />

          {/* Ring 2 - Segmented Primary Ring */}
          <div className="gsap-cyber-ring absolute w-[540px] h-[540px] rounded-full border-2 border-t-brand/70 border-r-transparent border-b-brand/40 border-l-transparent opacity-75" />

          {/* Ring 3 - Dotted Blue Accent Ring */}
          <div className="gsap-cyber-ring absolute w-[380px] h-[380px] rounded-full border border-blue-500/40 border-dotted opacity-60" />

          {/* Ring 4 - Inner Octagon Frame */}
          <div className="gsap-cyber-ring absolute w-[240px] h-[240px] border border-purple-500/50 rotate-45 opacity-50" />

          {/* GSAP 360° Radar Sweep Cone */}
          <div
            ref={radarSweepRef}
            className="absolute w-[520px] h-[520px] rounded-full overflow-hidden opacity-30"
          >
            <div
              className="w-1/2 h-1/2 absolute top-0 right-0 origin-bottom-left"
              style={{
                background:
                  "conic-gradient(from 0deg at 0% 100%, var(--theme-primary, #E60028) 0deg, transparent 65deg)",
              }}
            />
          </div>

          {/* Center Glowing Node */}
          <div className="relative flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-brand shadow-[0_0_20px_#E60028] animate-pulse" />
            <div className="absolute w-12 h-12 rounded-full border border-brand/40 animate-ping" />
          </div>
        </div>

        {/* GSAP Floating Wireframe Geometric Polygons (No Text) */}
        <div className="gsap-wireframe-item absolute top-[18%] left-[12%] w-20 h-20 border-2 border-brand/50 rotate-12" />
        <div className="gsap-wireframe-item absolute top-[22%] right-[14%] w-24 h-24 border-2 border-blue-500/40 rotate-45" />
        <div className="gsap-wireframe-item absolute bottom-[20%] left-[16%] w-28 h-28 border-2 border-purple-500/40 -rotate-12" />
        <div className="gsap-wireframe-item absolute bottom-[25%] right-[12%] w-20 h-20 border-2 border-amber-500/40 rotate-30" />

        {/* GSAP Corner Bracket Geometry */}
        <div className="gsap-wireframe-item absolute top-[10%] left-[6%] w-12 h-12 border-t-2 border-l-2 border-brand/80" />
        <div className="gsap-wireframe-item absolute top-[10%] right-[6%] w-12 h-12 border-t-2 border-r-2 border-blue-500/80" />
        <div className="gsap-wireframe-item absolute bottom-[10%] left-[6%] w-12 h-12 border-b-2 border-l-2 border-purple-500/80" />
        <div className="gsap-wireframe-item absolute bottom-[10%] right-[6%] w-12 h-12 border-b-2 border-r-2 border-brand/80" />

        {/* GSAP Glowing Grid Nodes */}
        <div className="gsap-grid-node absolute top-[32%] left-[24%] w-3 h-3 rounded-full bg-brand/80 shadow-[0_0_10px_#E60028]" />
        <div className="gsap-grid-node absolute top-[64%] right-[22%] w-3 h-3 rounded-full bg-blue-500/80 shadow-[0_0_10px_#0066FF]" />
        <div className="gsap-grid-node absolute bottom-[38%] left-[10%] w-3 h-3 rounded-full bg-purple-500/80 shadow-[0_0_10px_#8B5CF6]" />
        <div className="gsap-grid-node absolute top-[40%] right-[10%] w-3 h-3 rounded-full bg-amber-500/80 shadow-[0_0_10px_#F59E0B]" />

        {/* GSAP Arena Laser Sweep Line */}
        <div
          ref={laserRef}
          className="absolute top-1/2 left-0 w-1/3 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent blur-[1px] opacity-0"
        />
      </div>

      {/* ------------------------------------------------------------- */}
      {/* GSAP LAYER: Floating Energy Embers / Particle Stream          */}
      {/* ------------------------------------------------------------- */}
      <div ref={particlesRef} className="absolute inset-0 pointer-events-none z-10">
        {Array.from({ length: 40 }).map((_, i) => (
          <div
            key={i}
            className="gsap-particle absolute w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_rgba(230,0,40,0.9)]"
          />
        ))}
      </div>

      {/* ------------------------------------------------------------- */}
      {/* FRAMER MOTION LAYER: Laser Scanlines & Corner Accents         */}
      {/* ------------------------------------------------------------- */}

      {/* Continuous Vertical Laser Scanline Sweep */}
      <motion.div
        className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-60 pointer-events-none z-20 blur-[1px]"
        animate={{
          top: ["-5%", "105%"],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "linear",
        }}
      />

      {/* Corner Frame Accents (Abstract Lines Only - Zero Text) */}
      <div className="absolute inset-0 pointer-events-none z-20 p-8 flex flex-col justify-between">
        {/* Top Header Corner Accent Lines */}
        <div className="flex justify-between items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1 }}
            className="flex items-center gap-3"
          >
            <div className="w-3.5 h-3.5 bg-brand rotate-45 shadow-[0_0_10px_#E60028]" />
            <div className="h-[1px] w-44 bg-gradient-to-r from-brand to-transparent" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1 }}
            className="flex items-center gap-3 flex-row-reverse"
          >
            <div className="w-3.5 h-3.5 bg-blue-500 rotate-45 shadow-[0_0_10px_#0066FF]" />
            <div className="h-[1px] w-44 bg-gradient-to-l from-blue-500 to-transparent" />
          </motion.div>
        </div>

        {/* Bottom Footer Corner Accent Lines */}
        <div className="flex justify-between items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="flex items-center gap-3"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-brand shadow-[0_0_8px_#E60028]" />
            <div className="h-[1px] w-36 bg-gradient-to-r from-zinc-700 to-transparent" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="flex items-center gap-3 flex-row-reverse"
          >
            <div className="w-2.5 h-2.5 rounded-full bg-blue-400 shadow-[0_0_8px_#0066FF]" />
            <div className="h-[1px] w-36 bg-gradient-to-l from-zinc-700 to-transparent" />
          </motion.div>
        </div>
      </div>

      {/* Cinematic Vignette & Noise Blend */}
      <div className="absolute inset-0 pointer-events-none z-30 opacity-30 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(0,0,0,0.92)_100%)]" />
    </div>
  );
}
