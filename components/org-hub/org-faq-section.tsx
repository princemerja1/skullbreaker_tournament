"use client";

import { useState } from "react";
import { ChevronDown, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface OrgFaqSectionProps {
  whatsappNumber?: string;
}

const FAQS = [
  {
    q: "How does the prepaid credit system work?",
    a: "1 credit equals 1 complete tournament hosted on your portal for a flat ₹200, regardless of how many matches or days the tournament runs. Credits never expire and there are no ongoing monthly subscription fees. If you cancel an event before matches begin, the credit is immediately returned to your wallet.",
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
    q: "Where is our organization data stored?",
    a: "All data is hosted on secure cloud infrastructure powered by Supabase (PostgreSQL). Your tournament data, player registrations, and payment records are stored in isolated, encrypted databases with automated daily backups.",
  },
  {
    q: "Is player data shared between different organizations?",
    a: "No. Each organization's data is completely isolated. Player rosters, payment records, and match data from your organization are strictly private and never accessible to another organization on the platform.",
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

export function OrgFaqSection({ whatsappNumber = "919724768500" }: OrgFaqSectionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");

  return (
    <section className="py-16 sm:py-24 px-3 sm:px-4 max-w-4xl mx-auto font-sans space-y-8 sm:space-y-12">
      <div className="text-center space-y-2.5 sm:space-y-3">
        <span className="text-xs font-semibold text-brand uppercase tracking-wider">
          Frequently Asked Questions
        </span>
        <h3 className="text-2xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight">
          Everything you need to know
        </h3>
        <p className="text-zinc-400 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          Clear answers about hosting, payment collections, security, and platform features.
        </p>
      </div>

      <div className="space-y-2.5 sm:space-y-3">
        {FAQS.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                isOpen
                  ? "border-brand/40 bg-zinc-950/90 shadow-md"
                  : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
              }`}
            >
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full p-4 sm:p-5 md:p-6 text-left flex items-center justify-between gap-3 sm:gap-4 font-semibold text-white text-xs sm:text-sm md:text-base hover:text-brand transition-colors"
                aria-expanded={isOpen}
              >
                <span className="leading-snug">{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-400 transition-transform duration-300 shrink-0 ${
                    isOpen ? "rotate-180 text-brand" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-6 pb-4 sm:pb-6 text-xs sm:text-sm text-zinc-300 font-sans leading-relaxed border-t border-zinc-900/80 pt-3.5 sm:pt-4">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div className="p-5 sm:p-7 md:p-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 text-center space-y-3 sm:space-y-4 shadow-lg">
        <div className="space-y-1">
          <h4 className="text-sm sm:text-base md:text-lg font-bold text-white">
            Have a custom requirement or college festival query?
          </h4>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto px-2">
            Our team is always available on WhatsApp to answer questions or help configure your tournaments.
          </p>
        </div>

        <a
          href={`https://wa.me/${cleanPhone}?text=Hi%20SkullBreaker,%20I%20have%20a%20question%20about%20organization%20portals.`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-all shadow-lg shadow-emerald-600/20 w-full sm:w-auto"
        >
          <MessageSquare className="h-4 w-4" /> Message Us on WhatsApp (+{cleanPhone})
        </a>
      </div>
    </section>
  );
}
