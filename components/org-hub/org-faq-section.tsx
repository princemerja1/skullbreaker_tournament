"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

const FAQS = [
  {
    q: "How do Prepaid Tournament Credits work?",
    a: "When you purchase a Prepaid Pass (e.g. 5 Tournaments in the Pro Series Pack), your organization wallet is instantly credited with 5 tournament tokens. When you launch a tournament, 1 credit is deducted. Credits never expire, and there are no monthly subscription fees.",
  },
  {
    q: "Who collects the player entry fees?",
    a: "Your organization collects 100% of the entry fees directly. You configure your own UPI ID or QR code in your dashboard, and player registration payments transfer straight to your bank account without platform delays or deductions.",
  },
  {
    q: "What games are supported on the platform?",
    a: "SkullBreaker natively supports BGMI (Battlegrounds Mobile India), Free Fire MAX, Valorant, and custom competitive formats with automated point table calculations, kill trackers, and slot allocations.",
  },
  {
    q: "How do OBS Stream Overlays work?",
    a: "With the Pro and Elite passes, your admin dashboard generates live animated browser source URLs for OBS Studio and vMix. These display real-time team standings, player match cards, and scoreboard graphics during your live stream.",
  },
  {
    q: "Can we have our own custom tournament rules & terms?",
    a: "Yes. In your Organization Policy Center, you can toggle between SkullBreaker's official standard esports rulebook or publish your organization's custom rules, anti-cheat terms, and refund guidelines.",
  },
];

export function OrgFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-16 px-4 max-w-4xl mx-auto font-sans">
      <div className="text-center mb-10">
        <h2 className="text-xs font-bold text-brand uppercase tracking-widest font-mono mb-2">
          Got Questions?
        </h2>
        <h3 className="text-3xl font-extrabold uppercase text-white tracking-tight">
          Frequently Asked Questions
        </h3>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="glass-card rounded-xl border border-zinc-800 bg-zinc-950/60 overflow-hidden transition-colors"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full p-4 md:p-5 text-left flex items-center justify-between gap-4 font-bold text-white text-sm uppercase tracking-wide hover:text-brand transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-500 transition-transform duration-200 shrink-0 ${
                    isOpen ? "rotate-180 text-brand" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-4 md:px-5 pb-5 text-xs text-zinc-400 font-sans leading-relaxed border-t border-zinc-900/60 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 text-center space-y-3">
        <p className="text-sm font-bold text-white uppercase tracking-wider">
          Have custom tournament requirements or need collegiate sponsorship?
        </p>
        <p className="text-xs text-zinc-400">
          Our esports operations team is available on WhatsApp for direct organizer onboarding.
        </p>
        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20want%20to%20launch%20my%20organization%20portal."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-lg shadow-emerald-600/20"
        >
          <MessageSquare className="h-4 w-4" /> Chat with Esports Ops (+91 9724768500)
        </a>
      </div>
    </section>
  );
}
