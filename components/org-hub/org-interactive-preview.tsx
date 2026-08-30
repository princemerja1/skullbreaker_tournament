"use client";

import { useState } from "react";
import { Globe, Trophy, Tv, Sliders, CheckCircle2, ShieldCheck, Play, Users, IndianRupee, Sparkles } from "lucide-react";

export function OrgInteractivePreview() {
  const [activeTab, setActiveTab] = useState<"portal" | "leaderboard" | "overlay" | "admin">("portal");

  return (
    <section className="py-20 px-4 max-w-6xl mx-auto font-sans">
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-3.5 py-1 text-xs font-bold text-brand uppercase tracking-widest font-mono">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Live Feature Demonstration</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-white leading-tight">
          How Your SkullBreaker Portal Works
        </h2>
        <p className="text-zinc-400 text-sm sm:text-base font-sans">
          Experience what your organization's players, live-stream viewers, and tournament moderators see on your white-label platform.
        </p>
      </div>

      {/* Tab Selectors */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        <button
          onClick={() => setActiveTab("portal")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === "portal"
              ? "bg-brand text-white shadow-lg shadow-brand/20 border border-brand"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>1. Branded Tournament Site</span>
        </button>

        <button
          onClick={() => setActiveTab("leaderboard")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === "leaderboard"
              ? "bg-brand text-white shadow-lg shadow-brand/20 border border-brand"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span>2. Live Standings Table</span>
        </button>

        <button
          onClick={() => setActiveTab("overlay")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === "overlay"
              ? "bg-brand text-white shadow-lg shadow-brand/20 border border-brand"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Tv className="h-4 w-4" />
          <span>3. OBS Broadcast Graphics</span>
        </button>

        <button
          onClick={() => setActiveTab("admin")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === "admin"
              ? "bg-brand text-white shadow-lg shadow-brand/20 border border-brand"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>4. Admin Control Room</span>
        </button>
      </div>

      {/* Mock Browser Frame */}
      <div className="glass-card rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
        {/* Browser Top Bar */}
        <div className="bg-zinc-900/90 border-b border-zinc-800 px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-500/80" />
            <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
            <div className="h-3 w-3 rounded-full bg-green-500/80" />
          </div>

          <div className="flex-1 max-w-md bg-black/60 border border-zinc-800 rounded-lg px-3 py-1 text-[11px] font-mono text-zinc-400 truncate text-center">
            {activeTab === "portal" && "https://thunderbolt.skullbreaker.in/tournaments/thunder-championship-s3"}
            {activeTab === "leaderboard" && "https://thunderbolt.skullbreaker.in/tournaments/thunder-championship-s3/leaderboard"}
            {activeTab === "overlay" && "https://thunderbolt.skullbreaker.in/overlay/thunder-championship-s3"}
            {activeTab === "admin" && "https://thunderbolt.skullbreaker.in/admin/tournaments"}
          </div>

          <span className="text-[10px] font-mono text-brand uppercase tracking-wider font-bold">
            SkullBreaker Engine
          </span>
        </div>

        {/* Browser Content Viewport */}
        <div className="p-6 md:p-8 min-h-[380px] bg-gradient-to-b from-zinc-950 to-black text-left flex flex-col justify-center">
          {/* TAB 1: PORTAL */}
          {activeTab === "portal" && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-brand to-orange-600 flex items-center justify-center font-extrabold text-white text-xl shadow-lg">
                    TB
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-brand block mb-0.5">
                      Thunderbolt Esports • Powered by SkullBreaker
                    </span>
                    <h3 className="text-2xl font-extrabold uppercase text-white tracking-wide">
                      Thunderbolt Championship Season 3
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand text-white">
                    Registration Open
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-zinc-900 border border-zinc-800 text-zinc-300">
                    BGMI Squad
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] uppercase font-mono text-zinc-500 block">Entry Fee</span>
                  <span className="text-xl font-bold text-white mt-1 block">₹250 / Squad</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] uppercase font-mono text-zinc-500 block">Prize Pool</span>
                  <span className="text-xl font-bold text-emerald-400 mt-1 block">₹30,000 INR</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] uppercase font-mono text-zinc-500 block">Slots Booked</span>
                  <span className="text-xl font-bold text-white mt-1 block">22 / 24 Teams</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                  <span className="text-[10px] uppercase font-mono text-zinc-500 block">Payment Method</span>
                  <span className="text-xs font-bold text-amber-400 mt-1 block font-mono">100% Direct UPI QR</span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                  <p className="text-xs text-zinc-300">
                    Verified squad roster with SkullBreaker anti-cheat blacklist protection and room slot management.
                  </p>
                </div>
                <button className="px-5 py-2 rounded-lg bg-brand text-white font-bold uppercase tracking-wider text-xs shadow-md whitespace-nowrap">
                  Register Squad
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LEADERBOARD */}
          {activeTab === "leaderboard" && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div>
                  <h4 className="text-lg font-bold uppercase text-white tracking-wider">
                    Overall Points Table — Match Day 2
                  </h4>
                  <p className="text-xs text-zinc-500 font-mono">Official SkullBreaker 10-Point Battle Royale Matrix</p>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold uppercase font-mono">
                  Live Standings
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-800 text-zinc-400 font-mono uppercase text-[10px]">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Squad Name</th>
                      <th className="py-2 px-3 text-center">Matches</th>
                      <th className="py-2 px-3 text-center">WWCD</th>
                      <th className="py-2 px-3 text-center">Kills</th>
                      <th className="py-2 px-3 text-right">Total Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 font-sans">
                    <tr className="bg-amber-500/10 text-white font-bold">
                      <td className="py-2.5 px-3 text-amber-400 font-mono">#1</td>
                      <td className="py-2.5 px-3 uppercase tracking-wider flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-amber-500 text-black flex items-center justify-center text-[10px]">👑</span>
                        SkullForce Esports
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono">4</td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-400">2</td>
                      <td className="py-2.5 px-3 text-center font-mono">28</td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-400 text-sm">48 Pts</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/50 text-zinc-200">
                      <td className="py-2.5 px-3 text-zinc-400 font-mono">#2</td>
                      <td className="py-2.5 px-3 uppercase tracking-wider font-semibold">Viper Gaming</td>
                      <td className="py-2.5 px-3 text-center font-mono">4</td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-400">1</td>
                      <td className="py-2.5 px-3 text-center font-mono">22</td>
                      <td className="py-2.5 px-3 text-right font-mono text-white text-sm">37 Pts</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/50 text-zinc-200">
                      <td className="py-2.5 px-3 text-zinc-400 font-mono">#3</td>
                      <td className="py-2.5 px-3 uppercase tracking-wider font-semibold">Thunder Titans</td>
                      <td className="py-2.5 px-3 text-center font-mono">4</td>
                      <td className="py-2.5 px-3 text-center font-mono text-emerald-400">1</td>
                      <td className="py-2.5 px-3 text-center font-mono">19</td>
                      <td className="py-2.5 px-3 text-right font-mono text-white text-sm">34 Pts</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: OBS OVERLAY */}
          {activeTab === "overlay" && (
            <div className="space-y-4 animate-in fade-in">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-zinc-800 bg-black/90 p-6 flex flex-col justify-between shadow-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="px-3 py-1 rounded bg-brand text-white font-extrabold text-xs uppercase tracking-widest">
                      MATCH 3 • ERANGEL
                    </div>
                    <span className="text-zinc-400 text-xs font-mono">Thunderbolt Championship</span>
                  </div>
                  <div className="px-3 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-emerald-400 font-bold">
                    🔴 OBS BROWSER SOURCE
                  </div>
                </div>

                {/* Animated lower third overlay */}
                <div className="glass-card p-4 rounded-xl border border-brand/50 bg-black/85 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-brand flex items-center justify-center font-bold text-white">
                      MVP
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-brand font-bold block">Top Fragger • Match 3</span>
                      <h4 className="text-base font-extrabold uppercase text-white">Reaper_SB (SkullForce)</h4>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-extrabold font-mono text-brand">11 Kills</span>
                    <span className="text-[10px] text-zinc-400 block font-mono">1,840 Damage</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMIN COMMAND CENTER */}
          {activeTab === "admin" && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h4 className="text-base font-bold uppercase text-white tracking-wider">
                  Registration Queue & Slot Assignment
                </h4>
                <span className="px-2.5 py-0.5 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 text-xs font-bold font-mono">
                  2 Pending Verification
                </span>
              </div>

              <div className="space-y-2">
                <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h5 className="font-bold text-white uppercase text-xs">SkullForce Esports (Slot #1)</h5>
                    <p className="text-[11px] text-zinc-400 font-mono mt-0.5">Captain: Alex • UPI Ref: 489201934812</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1 rounded bg-zinc-800 text-zinc-300 text-xs font-mono hover:text-white">
                      View Screenshot (₹250)
                    </button>
                    <button className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase text-xs">
                      Approve Slot
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h5 className="font-bold text-white uppercase text-xs">Viper Gaming (Slot #2)</h5>
                    <p className="text-[11px] text-zinc-400 font-mono mt-0.5">Captain: Viper • UPI Ref: 489201934888</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1 rounded bg-zinc-800 text-zinc-300 text-xs font-mono hover:text-white">
                      View Screenshot (₹250)
                    </button>
                    <button className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase text-xs">
                      Approve Slot
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
