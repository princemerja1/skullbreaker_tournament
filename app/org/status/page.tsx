import Link from "next/link";
import { ArrowLeft, Building2, ShieldCheck, Sparkles } from "lucide-react";
import { OrgStatusTracker } from "@/components/org-hub/org-status-tracker";

export const metadata = {
  title: "Track Organization Application Status | CHARUSAT SPOURAL Esports B2B",
  description: "Check the review and approval status of your CHARUSAT SPOURAL organization subdomain application.",
};

export default function OrgStatusPage() {
  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-brand selection:text-white pt-24 pb-20 px-4">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="flex items-center justify-between">
          <Link
            href="/org"
            className="inline-flex items-center text-xs text-zinc-400 hover:text-white transition-colors font-mono uppercase tracking-widest gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Back to B2B Hub
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-widest text-brand bg-brand/10 border border-brand/20 px-2.5 py-1 rounded">
            Self-Service Status
          </span>
        </div>

        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/5 px-3.5 py-1 text-xs font-semibold text-brand tracking-wider uppercase mb-2">
            <Building2 className="h-3.5 w-3.5" />
            Application Tracker
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold uppercase tracking-widest text-white leading-tight">
            Check Your <span className="text-brand">Org Status</span>
          </h1>
          <p className="text-zinc-400 text-sm font-sans leading-relaxed">
            Enter the subdomain slug you chose or the contact email used during registration to see live approval status.
          </p>
        </div>

        <OrgStatusTracker />

        <div className="border-t border-zinc-900 pt-8 text-center text-xs text-zinc-500 font-mono">
          Need immediate onboarding assistance? Contact us at{" "}
          <a href="mailto:support@charusat.ac.in" className="text-brand hover:underline">
            support@charusat.ac.in
          </a>
        </div>
      </div>
    </div>
  );
}
