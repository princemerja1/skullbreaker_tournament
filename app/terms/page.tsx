import { branding } from "@/config/branding";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollText } from "lucide-react";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions | ${branding.appName}",
  description:
    "Read the terms, conditions, player eligibility requirements, and platform rules for participating in tournaments hosted on ${branding.appName}.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms & Conditions | ${branding.appName}",
    description: "Terms and conditions for players and teams on ${branding.appName}.",
    url: "${branding.urls.appUrl}/terms",
    siteName: "${branding.appName}",
  },
};

export default function TermsPage() {
  return (
    <div className="hero-gradient grid-pattern relative min-h-screen pt-16 sm:pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 relative z-10">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-6">
            <ScrollText className="h-4 w-4 text-brand" />
            Official Rulebook
          </div>
          <h1 className="text-5xl sm:text-7xl font-teko uppercase tracking-widest text-white mb-4 drop-shadow-lg">
            Terms & <span className="text-brand">Conditions</span>
          </h1>
          <p className="text-zinc-400 font-mono text-sm tracking-widest uppercase">
            Last Updated: June 2026
          </p>
        </div>

        <Card className="bgmi-metallic-card">
          <CardContent className="p-6 sm:p-12 space-y-10 text-zinc-300 text-sm sm:text-base leading-relaxed">
            
            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">01.</span> Participation & Connection Rules
              </h3>
              <p>
                By participating in ${branding.appName} tournaments, all players agree to strictly follow these rules and any instructions provided by tournament admins. All participants must be 18 years of age or older at the time of registration—participation by minors is strictly prohibited. Ignorance of the rules is not an excuse. iPads and tablets are strictly prohibited—only mobile phone (smartphone) gameplay is allowed. The organization (Org) will not be held responsible for any player's network issues, high ping, lag, or disconnections. Each participant is solely responsible for ensuring their device and connection are stable.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">02.</span> Organizer Rights
              </h3>
              <p>
                ${branding.appName} reserves the right to modify, suspend, or cancel the tournament or any match due to technical issues, fraud, or unforeseen circumstances beyond our control without prior notice. We prioritize the integrity of the tournament above all.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">03.</span> Final Decision Clause
              </h3>
              <p>
                In all matters relating to the tournament, including but not limited to game rules, player conduct, and match outcomes, the decision of the tournament admins is absolute and final. No further appeals will be entertained once a final decision has been rendered by the grievance committee.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">04.</span> Disqualification Rights
              </h3>
              <p>
                We reserve the right to disqualify any team or individual player without a refund if they are found to be using unauthorized software, abusing bugs, sharing accounts, colluding with other teams, failing to meet the minimum age requirement of 18+, or displaying toxic behavior towards other participants or staff members.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">05.</span> Payout Conditions
              </h3>
              <p>
                Prize money will be processed within 3 to 7 working days after the conclusion of the tournament and final verification of the leaderboards. Payouts will be sent only to the registered team captain's provided payment details. Government ID verification (proving age 18+ and identity) is mandatory before processing prize payouts to prevent fraud and maintain compliance.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">06.</span> Free Slot & Credit Policy
              </h3>
              <p>
                Free slots earned in completed tournaments provide a non-transferable credit equal to the entry fee of the winning tournament. When registering for a higher fee tournament, the credit is deducted from the entry fee, requiring payment of only the net difference. Credits cannot be redeemed for cash or carried over as unused balance.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-brand mb-3 flex items-center gap-2">
                <span className="text-white/20">07.</span> Acceptance of the Rulebook
              </h3>
              <p>
                By submitting a registration and paying the entry fee, you acknowledge that you have read, understood, and agreed to be bound by the official Rulebook and these Terms & Conditions.
              </p>
            </div>
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
