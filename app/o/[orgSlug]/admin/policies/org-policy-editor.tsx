"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateOrgPolicy } from "@/app/actions/org-admin";
import { Save, ExternalLink, Shield, ScrollText, FileText, CircleDollarSign, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";

interface PolicyData {
  policy_type: string;
  use_custom: boolean;
  title: string | null;
  content: string | null;
}

interface OrgPolicyEditorProps {
  orgSlug: string;
  orgName: string;
  existingPolicies: Record<string, PolicyData>;
}

const POLICY_TYPES = [
  {
    key: "rules",
    name: "Rule Book & Regulations",
    icon: Shield,
    defaultPath: "/rules",
    orgPath: "/rules",
    placeholderTitle: "Official Rules & Regulations",
    placeholderContent: "## 1. General Conduct\nAll teams must follow standard esports fair-play guidelines...\n\n## 2. Match Rules\n- No emulators allowed.\n- Check-in 15 mins before match.",
  },
  {
    key: "anti_cheat",
    name: "Anti-Cheat & Fair Play Policy",
    icon: Shield,
    defaultPath: "/rules",
    orgPath: "/fair-play",
    placeholderTitle: "Anti-Cheat & Fair Play Guidelines",
    placeholderContent: "## Anti-Cheat Verification\n- Screen recordings may be requested.\n- Hacks, scripts, or third-party tools result in immediate ban.",
  },
  {
    key: "terms",
    name: "Terms & Conditions",
    icon: ScrollText,
    defaultPath: "/terms",
    orgPath: "/terms",
    placeholderTitle: "Terms & Conditions",
    placeholderContent: "## 1. Agreement\nBy registering for tournaments hosted by our organization, you agree to these terms...",
  },
  {
    key: "privacy",
    name: "Privacy Policy",
    icon: FileText,
    defaultPath: "/privacy",
    orgPath: "/privacy",
    placeholderTitle: "Privacy Policy",
    placeholderContent: "## Data Collection\nWe collect player IGNs, team captain emails, and contact numbers strictly for tournament operations.",
  },
  {
    key: "refund",
    name: "Refund & Cancellation Policy",
    icon: CircleDollarSign,
    defaultPath: "/refund",
    orgPath: "/refund",
    placeholderTitle: "Refund & Cancellation Policy",
    placeholderContent: "## Entry Fee Refunds\n- Entry fees are non-refundable once match slots are assigned.\n- If a tournament is cancelled by admins, full refunds will be issued.",
  },
];

export function OrgPolicyEditor({ orgSlug, orgName, existingPolicies }: OrgPolicyEditorProps) {
  const [activeType, setActiveType] = useState("rules");
  const [policiesState, setPoliciesState] = useState<Record<string, { useCustom: boolean; title: string; content: string }>>(() => {
    const initialState: Record<string, { useCustom: boolean; title: string; content: string }> = {};
    for (const p of POLICY_TYPES) {
      const existing = existingPolicies[p.key];
      initialState[p.key] = {
        useCustom: existing?.use_custom ?? false,
        title: existing?.title || "",
        content: existing?.content || "",
      };
    }
    return initialState;
  });

  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleToggle = (key: string, value: boolean) => {
    setPoliciesState(prev => ({
      ...prev,
      [key]: { ...prev[key], useCustom: value }
    }));
  };

  const handleFieldChange = (key: string, field: "title" | "content", val: string) => {
    setPoliciesState(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: val }
    }));
  };

  const handleSave = (key: string) => {
    const current = policiesState[key];
    setSavingKey(key);
    
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.append("org_slug", orgSlug);
        formData.append("policy_type", key);
        formData.append("use_custom", current.useCustom ? "true" : "false");
        formData.append("title", current.title);
        formData.append("content", current.content);

        await updateOrgPolicy(formData);
        setToastMsg(`✅ Policy saved successfully!`);
        setTimeout(() => setToastMsg(""), 3000);
      } catch (err: any) {
        console.error(err);
        alert("Failed to save policy: " + (err?.message || "Error"));
      } finally {
        setSavingKey(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs font-bold rounded-lg animate-in fade-in">
          {toastMsg}
        </div>
      )}

      {/* Tabs list for 5 policies */}
      <div className="flex overflow-x-auto gap-2 border-b border-zinc-800 pb-2 scrollbar-none">
        {POLICY_TYPES.map((p) => {
          const Icon = p.icon;
          const isSelected = activeType === p.key;
          const isCustom = policiesState[p.key]?.useCustom;

          return (
            <button
              key={p.key}
              onClick={() => setActiveType(p.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold font-mono uppercase tracking-wider transition-colors whitespace-nowrap ${
                isSelected
                  ? "bg-brand text-white shadow-lg"
                  : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{p.name}</span>
              {isCustom ? (
                <span className="ml-1 text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono">
                  Custom
                </span>
              ) : (
                <span className="ml-1 text-[9px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-mono">
                  Default
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Policy Editor Pane */}
      {POLICY_TYPES.map((p) => {
        if (p.key !== activeType) return null;

        const current = policiesState[p.key];
        const isSaving = savingKey === p.key && isPending;

        return (
          <div key={p.key} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h2 className="text-xl font-bold uppercase tracking-wider text-white flex items-center gap-2">
                  <p.icon className="h-5 w-5 text-brand" /> {p.name}
                </h2>
                <p className="text-xs text-zinc-400 font-sans mt-0.5">
                  Configure whether {orgName} uses CHARUSAT SPOURAL's default policy or custom text.
                </p>
              </div>

              <div className="flex items-center gap-3 bg-zinc-950 p-2 border border-zinc-800 rounded-lg">
                <span className="text-xs text-zinc-400 font-mono">Mode:</span>
                <button
                  type="button"
                  onClick={() => handleToggle(p.key, false)}
                  className={`px-3 py-1.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-colors ${
                    !current.useCustom
                      ? "bg-zinc-800 text-white border border-zinc-700 shadow"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Use CHARUSAT SPOURAL Default
                </button>
                <button
                  type="button"
                  onClick={() => handleToggle(p.key, true)}
                  className={`px-3 py-1.5 rounded text-xs font-bold font-mono uppercase tracking-wider transition-colors ${
                    current.useCustom
                      ? "bg-brand text-white shadow"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Use Custom Policy
                </button>
              </div>
            </div>

            {!current.useCustom ? (
              <div className="p-6 bg-zinc-950/60 border border-zinc-800 rounded-xl text-center space-y-4">
                <div className="h-12 w-12 rounded-full bg-brand/10 border border-brand/30 flex items-center justify-center mx-auto text-brand">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-wider">Using CHARUSAT SPOURAL Standard {p.name}</h3>
                  <p className="text-xs text-zinc-400 font-sans max-w-md mx-auto mt-1">
                    Players registering for {orgName} tournaments will be directed to the platform's standard policy.
                  </p>
                </div>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <Link
                    href={p.defaultPath}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-brand hover:underline"
                  >
                    Preview CHARUSAT SPOURAL Default Policy <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor={`title-${p.key}`} className="text-xs text-zinc-200 uppercase tracking-wider">
                    Custom Page Title
                  </Label>
                  <Input
                    id={`title-${p.key}`}
                    value={current.title}
                    onChange={(e) => handleFieldChange(p.key, "title", e.target.value)}
                    placeholder={p.placeholderTitle}
                    className="bg-zinc-950 border-zinc-800 text-white text-xs font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`content-${p.key}`} className="text-xs text-zinc-200 uppercase tracking-wider">
                      Policy Content (Markdown Supported)
                    </Label>
                    <span className="text-[10px] text-zinc-500 font-mono">Use # for headings, - for lists, **bold**</span>
                  </div>
                  <Textarea
                    id={`content-${p.key}`}
                    value={current.content}
                    onChange={(e) => handleFieldChange(p.key, "content", e.target.value)}
                    placeholder={p.placeholderContent}
                    rows={14}
                    className="bg-zinc-950 border-zinc-800 text-white text-xs font-mono leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Link
                    href={`/o/${orgSlug}${p.orgPath}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white"
                  >
                    Preview Live Custom Page <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-zinc-800 flex justify-end">
              <Button
                type="button"
                onClick={() => handleSave(p.key)}
                disabled={isSaving}
                className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider gap-2 px-6"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save {p.name} Settings
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
