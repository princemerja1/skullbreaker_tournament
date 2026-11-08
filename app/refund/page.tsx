import { branding } from "@/config/branding";
import { Card, CardContent } from "@/components/ui/card";
import { CircleDollarSign } from "lucide-react";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | ${branding.appName}",
  description:
    "Learn about ${branding.appName}'s cancellation and refund guidelines for tournament entry fees and prepaid organizer credit passes.",
  alternates: {
    canonical: "/refund",
  },
  openGraph: {
    title: "Refund & Cancellation Policy | ${branding.appName}",
    description: "Refund and cancellation guidelines for ${branding.shortName} tournament participants and organizations.",
    url: "${branding.urls.appUrl}/refund",
    siteName: "${branding.appName}",
  },
};

export default function RefundPage() {
  return (
    <div className="hero-gradient grid-pattern relative min-h-screen pt-16 sm:pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 relative z-10">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-4 py-2 text-xs font-semibold text-green-400 tracking-wider uppercase mb-6">
            <CircleDollarSign className="h-4 w-4" />
            Financial Policy
          </div>
          <h1 className="text-5xl sm:text-7xl font-teko uppercase tracking-widest text-white mb-4 drop-shadow-lg">
            Refund <span className="text-green-500">Policy</span>
          </h1>
          <p className="text-zinc-400 font-mono text-sm tracking-widest uppercase">
            Cancellations and Refunds
          </p>
        </div>

        <Card className="bgmi-metallic-card border-green-900/30">
          <CardContent className="p-6 sm:p-12 space-y-10 text-zinc-300 text-sm sm:text-base leading-relaxed">
            
            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-green-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">01.</span> When Refunds Are Allowed
              </h3>
              <p>
                You are eligible for a full refund of your entry fee if the tournament is completely cancelled by the organizers due to unforeseen technical difficulties, insufficient registrations, or administrative reasons.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-red-950/20 border border-red-900/30">
              <h3 className="text-2xl font-teko uppercase tracking-wider text-red-400 mb-4 flex items-center gap-2">
                <span className="text-white/20">02.</span> When Refunds Are NOT Allowed
              </h3>
              <p className="mb-4 text-zinc-400">
                Refunds will strictly <strong className="text-red-400">NOT</strong> be issued under the following conditions:
              </p>
              <ul className="space-y-3 list-none">
                <li className="flex gap-3 items-start">
                  <span className="text-red-500 font-bold">•</span>
                  <span>Your team fails to join the lobby on time for the scheduled match.</span>
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-red-500 font-bold">•</span>
                  <span>Your team is disqualified for violating the fair play rules or terms and conditions.</span>
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-red-500 font-bold">•</span>
                  <span>You voluntarily withdraw from the tournament within 24 hours of the scheduled start time.</span>
                </li>
                <li className="flex gap-3 items-start">
                  <span className="text-red-500 font-bold">•</span>
                  <span>Network issues, device crashes, power cuts, or personal emergencies affecting your players during the match.</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-green-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">03.</span> Refund Processing Time
              </h3>
              <p>
                Approved refunds will be processed back to the original payment method (UPI, Card, NetBanking) within <strong className="text-zinc-100">5 to 7 business days</strong>. Please note that exact reflection times in your bank account may vary depending on your bank's processing speeds and the payment gateway.
              </p>
            </div>
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
