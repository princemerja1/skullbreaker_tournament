import { Shield, ScrollText, FileText, CircleDollarSign, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";

interface PolicyItem {
  policy_type: string;
  use_custom: boolean;
  title?: string | null;
  updated_at?: string;
}

interface OrgPoliciesOverviewProps {
  orgSlug: string;
  policies: PolicyItem[];
}

const POLICY_META: Record<string, { name: string; icon: any; path: string }> = {
  rules: { name: "Rulebook & Regulations", icon: Shield, path: "/rules" },
  anti_cheat: { name: "Anti-Cheat & Fair Play", icon: Shield, path: "/fair-play" },
  terms: { name: "Terms & Conditions", icon: ScrollText, path: "/terms" },
  privacy: { name: "Privacy Policy", icon: FileText, path: "/privacy" },
  refund: { name: "Refund & Cancellation", icon: CircleDollarSign, path: "/refund" },
};

export function OrgPoliciesOverview({ orgSlug, policies }: OrgPoliciesOverviewProps) {
  const policyMap = new Map(policies.map((p) => [p.policy_type, p]));

  return (
    <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
      <div className="p-4 bg-zinc-950/60 border-b border-zinc-800 flex items-center justify-between">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2">
          <FileText className="h-4 w-4 text-brand" /> Legal Policies & Compliance Status
        </h3>
        <Link
          href={`/o/${orgSlug}/admin/policies`}
          target="_blank"
          className="text-[11px] font-mono text-brand hover:underline flex items-center gap-1"
        >
          Open Org Policy Editor <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <div className="divide-y divide-zinc-800/60 p-4 space-y-3 font-sans">
        {Object.entries(POLICY_META).map(([key, meta]) => {
          const Icon = meta.icon;
          const policy = policyMap.get(key);
          const isCustom = policy?.use_custom ?? false;

          return (
            <div key={key} className="pt-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                  <Icon className="h-4 w-4 text-zinc-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{meta.name}</h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    {isCustom ? `Custom: "${policy?.title || meta.name}"` : "Using CHARUSAT SPOURAL Default"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded font-bold border ${
                    isCustom
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-zinc-900 text-zinc-400 border-zinc-800"
                  }`}
                >
                  {isCustom ? "Custom Policy" : "Default Policy"}
                </span>

                <Link
                  href={`/o/${orgSlug}${meta.path}`}
                  target="_blank"
                  className="text-zinc-500 hover:text-white"
                  title="Preview public policy"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
