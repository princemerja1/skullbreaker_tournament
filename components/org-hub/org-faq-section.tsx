"use client";

import { useState } from "react";
import { ChevronDown, MessageSquare } from "lucide-react";

const FAQS = [
  {
    q: "How does the prepaid credit system work?",
    a: "1 credit equals 1 complete tournament hosted on your portal, regardless of how many matches or days the tournament runs. Credits never expire and there are no ongoing monthly subscription fees. If you cancel an event before matches begin, the credit is immediately returned to your wallet.",
  },
  {
    q: "How do player entry fees reach my bank account?",
    a: "Directly into your account. In your organization settings, you provide your UPI ID (GPay, PhonePe, Paytm, BHIM) and optional QR code image. When players register, they pay your UPI directly and upload the payment reference. We take 0% commission.",
  },
  {
    q: "How do we prevent fake payment submissions?",
    a: "Your admin dashboard includes a quick verification queue where you can check the transaction reference (UTR) with your bank before approving a team's slot. Rejecting a team frees up the slot automatically.",
  },
  {
    q: "How do OBS Studio broadcast overlays work?",
    a: "Each tournament provides a direct overlay link. In OBS Studio or Streamlabs, add a new Browser Source (1920x1080) and paste the link. It automatically animates live standings, match schedules, and MVP highlights on your stream.",
  },
  {
    q: "What games and scoring rules are supported?",
    a: "SkullBreaker natively supports BGMI, Free Fire MAX, and Valorant. For battle royale titles, you can use official competitive scoring rules or configure custom placement and kill points.",
  },
  {
    q: "Can I invite co-hosts, casters, and moderators?",
    a: "Yes. You can invite your team members with role-based permissions (Org Owner, Org Admin, Org Moderator). They can enter scores and verify payments without needing your master login credentials.",
  },
];

export function OrgFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-24 px-4 max-w-4xl mx-auto font-sans space-y-12">
      <div className="text-center space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Frequently Asked Questions
        </span>
        <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Everything you need to know
        </h3>
        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
          Clear answers about hosting, payment collections, and platform features.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-zinc-800 bg-zinc-950/60 overflow-hidden transition-colors"
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full p-5 md:p-6 text-left flex items-center justify-between gap-4 font-semibold text-white text-sm sm:text-base hover:text-brand transition-colors"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-400 transition-transform duration-200 shrink-0 ${
                    isOpen ? "rotate-180 text-brand" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 md:px-6 pb-6 text-xs sm:text-sm text-zinc-300 font-sans leading-relaxed border-t border-zinc-900/80 pt-4">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 text-center space-y-4">
        <div className="space-y-1">
          <h4 className="text-base font-bold text-white">
            Have a custom requirement or college festival query?
          </h4>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
            Our team is always available on WhatsApp to answer questions or help configure your tournaments.
          </p>
        </div>

        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20have%20a%20question%20about%20organization%20portals."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-emerald-600/20"
        >
          <MessageSquare className="h-4 w-4" /> Message Us on WhatsApp (+91 9724768500)
        </a>
      </div>
    </section>
  );
}
