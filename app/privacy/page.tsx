import { branding } from "@/config/branding";
import { Card, CardContent } from "@/components/ui/card";
import { Shield } from "lucide-react";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | ${branding.appName}",
  description:
    "Learn how ${branding.appName} collects, stores, and protects your gamer profile data, contact details, and payment verifications securely.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy | ${branding.appName}",
    description: "Learn how ${branding.appName} protects your personal data and gaming identity.",
    url: "${branding.urls.appUrl}/privacy",
    siteName: "${branding.appName}",
  },
};

export default function PrivacyPage() {
  return (
    <div className="hero-gradient grid-pattern relative min-h-screen pt-16 sm:pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 relative z-10">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-400 tracking-wider uppercase mb-6">
            <Shield className="h-4 w-4" />
            Data Protection
          </div>
          <h1 className="text-5xl sm:text-7xl font-teko uppercase tracking-widest text-white mb-4 drop-shadow-lg">
            Privacy <span className="text-blue-500">Policy</span>
          </h1>
          <p className="text-zinc-400 font-mono text-sm tracking-widest uppercase">
            Your Data and How We Handle It
          </p>
        </div>

        <Card className="bgmi-metallic-card border-blue-900/30">
          <CardContent className="p-6 sm:p-12 space-y-10 text-zinc-300 text-sm sm:text-base leading-relaxed">
            
            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-blue-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">01.</span> What User Data We Collect
              </h3>
              <p>
                When you register for a ${branding.appName} tournament, we collect basic necessary information including:
                team names, player in-game names (IGNs), team captain contact details (WhatsApp numbers and email addresses), and payment confirmation details (transaction IDs).
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-blue-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">02.</span> Why We Collect It
              </h3>
              <p>
                Your data is strictly used for tournament operations. This includes creating the match lobbies, communicating match schedules, distributing prize payouts, and ensuring competitive integrity by verifying player identities against our blacklists.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-blue-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">03.</span> How Long We Keep It
              </h3>
              <p>
                We retain tournament registration data for a maximum of 60 days following the conclusion of an event to handle any disputes, delayed prize distribution, or follow-up communications. After this period, personal contact details are securely deleted, though public match records and leaderboards may remain archived indefinitely for historical tracking.
              </p>
            </div>

            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-blue-400 mb-3 flex items-center gap-2">
                <span className="text-white/20">04.</span> Data Issues and Support
              </h3>
              <p>
                We do not sell, rent, or share your data with any third-party marketers. If you have any concerns regarding your privacy or wish to request the deletion of your personal data before the standard 60-day window, you can directly contact our grievance officer through our official Contact Support page.
              </p>
            </div>
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
