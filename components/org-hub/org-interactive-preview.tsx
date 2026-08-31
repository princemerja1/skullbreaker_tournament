"use client";

import { useState } from "react";
import { Globe, Trophy, Tv, Sliders, CheckCircle2, ShieldCheck, Users, IndianRupee } from "lucide-react";

export function OrgInteractivePreview() {
  const [activeTab, setActiveTab] = useState<"portal" | "leaderboard" | "overlay" | "admin">("portal");

  return (
    <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-6xl mx-auto font-sans">
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-2.5 sm:space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Interactive Walkthrough
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
          See how your organization portal operates
        </h2>
        <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          Explore the player registration experience, automated leaderboards, live broadcast graphics, and backend control center.
        </p>
      </div>

      {/* Tab Selectors (Horizontal scroll on mobile, flex-wrap centered on desktop) */}
      <div className="flex overflow-x-auto pb-2 sm:pb-0 sm:flex-wrap items-center justify-start sm:justify-center gap-2 mb-6 sm:mb-8 scrollbar-none px-1">
        <button
          onClick={() => setActiveTab("portal")}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
            activeTab === "portal"
              ? "bg-brand text-white shadow-lg shadow-brand/20"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>Branded Public Portal</span>
        </button>

        <button
          onClick={() => setActiveTab("leaderboard")}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
            activeTab === "leaderboard"
              ? "bg-brand text-white shadow-lg shadow-brand/20"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Trophy className="h-4 w-4" />
          <span>Live Points Table</span>
        </button>

        <button
          onClick={() => setActiveTab("overlay")}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
            activeTab === "overlay"
              ? "bg-brand text-white shadow-lg shadow-brand/20"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Tv className="h-4 w-4" />
          <span>Live Stream Overlays</span>
        </button>

        <button
          onClick={() => setActiveTab("admin")}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shrink-0 ${
            activeTab === "admin"
              ? "bg-brand text-white shadow-lg shadow-brand/20"
              : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800"
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>Organizer Admin Room</span>
        </button>
      </div>

      {/* Interactive Display Card */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
        {/* Top Header info bar */}
        <div className="bg-zinc-900/90 border-b border-zinc-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400 truncate">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-zinc-200 font-medium truncate">
              {activeTab === "portal" && "Player Portal View • yourorg.skullbreaker.in"}
              {activeTab === "leaderboard" && "Automated Points & Standings View"}
              {activeTab === "overlay" && "OBS Studio Browser Source Overlay (1920x1080)"}
              {activeTab === "admin" && "Organizer Control Room & Verification Desk"}
            </span>
          </div>

          <span className="text-[11px] text-zinc-500 font-medium shrink-0">
            Live Preview
          </span>
        </div>

        {/* Content Viewport */}
        <div className="p-4 sm:p-6 md:p-8 min-h-[380px] bg-gradient-to-b from-zinc-950 to-black text-left flex flex-col justify-center">
          {/* TAB 1: PORTAL */}
          {activeTab === "portal" && (
            <div className="space-y-5 max-w-4xl mx-auto w-full animate-in fade-in">
              {/* Fake Portal Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-orange-600/20 border border-orange-500/40 flex items-center justify-center font-bold text-orange-400 text-base sm:text-lg shrink-0">
                    TG
                  </div>
                  <div>
                    <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      Thunder Gaming Esports
                    </h4>
                    <p className="text-[11px] sm:text-xs text-zinc-400">
                      Official Hub • thunderbolt.skullbreaker.in
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold">
                    Direct UPI Enabled
                  </span>
                </div>
              </div>

              {/* Tournament Showcase Banner */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-brand text-white">
                      Registration Open
                    </span>
                    <span className="text-[11px] sm:text-xs text-zinc-400">BGMI Squad Invitational</span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-bold text-white">
                    Thunderbolt Series • Season 3
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Prize Pool: <strong className="text-white">₹25,000</strong> • Entry: <strong className="text-white">₹100 / squad</strong> • Slots: <strong className="text-white">20 / 48 filled</strong>
                  </p>
                </div>

                <button className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand text-white font-semibold text-xs shrink-0 shadow-md shadow-brand/20">
                  Register Squad
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-zinc-400">
                <div className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800 flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Custom Rulebook</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800 flex items-center gap-2.5">
                  <IndianRupee className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>0% Deductions</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900/40 border border-zinc-800 flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" />
                  <span>Anti-Cheat Protected</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LEADERBOARD */}
          {activeTab === "leaderboard" && (
            <div className="space-y-4 max-w-4xl mx-auto w-full animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div>
                  <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    Official Match Standings • Round 3
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Auto-calculated with official placement points and kill bonuses
                  </p>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 font-medium self-start sm:self-auto">
                  Matches: 3 / 5
                </span>
              </div>

              {/* Table (Responsive scroll container) */}
              <div className="rounded-xl border border-zinc-800 overflow-x-auto bg-zinc-950/80">
                <table className="w-full text-xs text-left min-w-[480px]">
                  <thead className="bg-zinc-900/80 text-zinc-400 uppercase text-[10px] font-semibold border-b border-zinc-800">
                    <tr>
                      <th className="p-3">Rank</th>
                      <th className="p-3">Team Name</th>
                      <th className="p-3 text-center">WWCD</th>
                      <th className="p-3 text-center">Place Pts</th>
                      <th className="p-3 text-center">Kill Pts</th>
                      <th className="p-3 text-right">Total Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                    <tr className="bg-brand/5">
                      <td className="p-3 font-bold text-amber-400">#1</td>
                      <td className="p-3 font-bold text-white flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-red-600/30 border border-red-500/50 flex items-center justify-center text-[9px] font-bold text-red-400 shrink-0">
                          GL
                        </span>
                        GodLike Esports
                      </td>
                      <td className="p-3 text-center font-bold text-amber-400">2</td>
                      <td className="p-3 text-center">26</td>
                      <td className="p-3 text-center">21</td>
                      <td className="p-3 text-right font-extrabold text-white text-sm">47</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-zinc-300">#2</td>
                      <td className="p-3 font-bold text-white flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-blue-600/30 border border-blue-500/50 flex items-center justify-center text-[9px] font-bold text-blue-400 shrink-0">
                          TX
                        </span>
                        Team XSpark
                      </td>
                      <td className="p-3 text-center font-bold">1</td>
                      <td className="p-3 text-center">18</td>
                      <td className="p-3 text-center">19</td>
                      <td className="p-3 text-right font-extrabold text-white text-sm">37</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-bold text-zinc-400">#3</td>
                      <td className="p-3 font-bold text-white flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-yellow-600/30 border border-yellow-500/50 flex items-center justify-center text-[9px] font-bold text-yellow-400 shrink-0">
                          IQ
                        </span>
                        iQOO Soul
                      </td>
                      <td className="p-3 text-center font-bold">0</td>
                      <td className="p-3 text-center">15</td>
                      <td className="p-3 text-center">16</td>
                      <td className="p-3 text-right font-extrabold text-white text-sm">31</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] sm:text-xs text-zinc-400 pt-1 gap-1">
                <span>Tiebreaker rules automatically applied.</span>
                <span className="text-brand font-semibold">Share standings link with your community</span>
              </div>
            </div>
          )}

          {/* TAB 3: OVERLAY */}
          {activeTab === "overlay" && (
            <div className="space-y-4 max-w-4xl mx-auto w-full text-center animate-in fade-in">
              <div className="relative rounded-2xl border-2 border-brand/50 bg-gradient-to-tr from-zinc-950 via-zinc-900 to-zinc-950 p-4 sm:p-8 overflow-hidden shadow-2xl">
                {/* Broadcast Graphics Simulated Header */}
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4 sm:mb-6 gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-ping shrink-0" />
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-red-500">
                      LIVE BROADCAST OVERLAY
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-xs font-semibold text-white truncate">
                    THUNDER GAMING • FINALS
                  </span>
                </div>

                {/* MVP Fragger Showcase */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 items-center text-left">
                  <div className="space-y-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] sm:text-xs font-bold">
                      MATCH MVP
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-white">
                      JONATHAN <span className="text-zinc-400 font-normal">/ GodLike</span>
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Kills: <strong className="text-white">9</strong> • Damage: <strong className="text-white">1,480 HP</strong> • Survival: <strong className="text-white">24m 12s</strong>
                    </p>
                  </div>

                  <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3.5 space-y-2">
                    <div className="text-xs text-zinc-400 font-medium">OBS Studio Integration:</div>
                    <code className="text-[10px] sm:text-[11px] text-brand bg-black/80 p-2 rounded block break-all font-mono">
                      https://thunderbolt.skullbreaker.in/overlay/thunder-s3
                    </code>
                    <p className="text-[10px] sm:text-[11px] text-zinc-500">
                      Paste as a 1920x1080 Browser Source. Overlays animate automatically.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMIN */}
          {activeTab === "admin" && (
            <div className="space-y-4 max-w-4xl mx-auto w-full animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <div>
                  <h4 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    Payment & Slot Verification Queue
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Review incoming player payments, verify UPI transaction IDs, and allocate room slots
                  </p>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold self-start sm:self-auto">
                  2 Pending Review
                </span>
              </div>

              {/* Verification Cards */}
              <div className="space-y-2.5">
                <div className="p-3.5 sm:p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs sm:text-sm">Team Vitality India</span>
                      <span className="text-[11px] text-zinc-400 font-medium">(Captain: Rohit M.)</span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      UTR: <strong className="text-zinc-200">421980449120</strong> • Paid: <strong className="text-emerald-400">₹100 via PhonePe</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors">
                      View Slip
                    </button>
                    <button className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors">
                      Approve Slot
                    </button>
                  </div>
                </div>

                <div className="p-3.5 sm:p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs sm:text-sm">Reckoning Esports</span>
                      <span className="text-[11px] text-zinc-400 font-medium">(Captain: Aman S.)</span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      UTR: <strong className="text-zinc-200">510928374619</strong> • Paid: <strong className="text-emerald-400">₹100 via GPay</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition-colors">
                      View Slip
                    </button>
                    <button className="flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors">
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
