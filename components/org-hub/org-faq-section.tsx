"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle, MessageSquare, HeartHandshake } from "lucide-react";

const FAQS = [
  {
    q: "How does the prepaid credit pass system work?",
    a: "It's simple: 1 credit = 1 full tournament hosted on your portal (regardless of how many matches or days it runs). Credits never expire, and there are no monthly subscription fees. If you cancel an event before matches start, the credit is immediately returned to your wallet.",
  },
  {
    q: "How do player entry fees reach my bank account?",
    a: "100% directly. In your admin branding settings, you enter your UPI ID (GPay, PhonePe, Paytm, BHIM) and optional QR code image. When players register, they pay your UPI directly and upload the screenshot. We take 0% commission.",
  },
  {
    q: "How do we prevent fake payment screenshots or trolls?",
    a: "Your admin dashboard has an instant 1-click verification queue. You can quickly cross-check the transaction reference with your bank or UPI app before approving their team slot. Rejecting a team frees up the slot automatically.",
  },
  {
    q: "How do the OBS Studio broadcast overlays work?",
    a: "In your tournament dashboard, you get a direct overlay link. In OBS Studio or Streamlabs, add a new 'Browser Source' (1920x1080) and paste the URL. It will automatically animate live match standings, round schedules, and top MVP fragger popups without any graphic design work.",
  },
  {
    q: "What games and scoring rules are supported?",
    a: "SkullBreaker natively supports BGMI, Free Fire MAX, and Valorant. For battle royales, you can use the official 10-point / 15-point BR rules or customize placement points and kill points in JSON.",
  },
  {
    q: "Can I invite co-organizers, casters, and moderators?",
    a: "Yes! You can invite your team members with role-based permissions (Org Owner, Org Admin, Org Moderator). They can enter match scores and approve payments without needing your master login credentials.",
  },
];

export function OrgFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-20 px-4 max-w-4xl mx-auto font-sans space-y-10">
      <div className="text-center space-y-2">
        <h2 className="text-xs font-bold text-brand uppercase tracking-widest font-mono">
          Common Questions
        </h2>
        <h3 className="text-3xl sm:text-4xl font-extrabold uppercase text-white tracking-tight">
          Everything You Wanted To Know
        </h3>
        <p className="text-zinc-400 text-sm">
          No jargon, no corporate fluff. Straight answers from real esports organizers.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="glass-card rounded-2xl border border-zinc-800 bg-zinc-950/60 overflow-hidden transition-colors"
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
                <div className="px-4 md:px-5 pb-5 text-xs text-zinc-300 font-sans leading-relaxed border-t border-zinc-900/60 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-6 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 text-center space-y-4">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-brand/10 text-brand mx-auto">
          <HeartHandshake className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-base font-bold text-white uppercase tracking-wider">
            Still have a question or special collegiate requirement?
          </h4>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            We are gamers and organizers too. Text our operations team directly on WhatsApp anytime.
          </p>
        </div>

        <a
          href="https://wa.me/919724768500?text=Hi%20SkullBreaker,%20I%20have%20a%20question%20about%20organization%20portals."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-lg shadow-emerald-600/20"
        >
          <MessageSquare className="h-4 w-4" /> Message Us on WhatsApp (+91 9724768500)
        </a>
      </div>
    </section>
  );
}
