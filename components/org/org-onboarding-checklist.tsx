"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle, ArrowRight, Sparkles, ChevronDown, ChevronUp, Palette, CreditCard, Trophy, Users2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  href: string;
  actionText: string;
  icon: any;
}

interface OrgOnboardingChecklistProps {
  orgSlug: string;
  orgName: string;
  primaryColor: string;
  hasLogo: boolean;
  hasPaymentSetup: boolean;
  hasTournament: boolean;
  hasCustomPolicies: boolean;
  hasTeamMembers: boolean;
}

export function OrgOnboardingChecklist({
  orgSlug,
  orgName,
  primaryColor,
  hasLogo,
  hasPaymentSetup,
  hasTournament,
  hasCustomPolicies,
  hasTeamMembers,
}: OrgOnboardingChecklistProps) {
  const steps: OnboardingStep[] = [
    {
      id: "branding",
      title: "Set up Brand & Logo",
      description: "Upload your esports organization logo, set brand accent colors, and add socials.",
      completed: hasLogo,
      href: `/o/${orgSlug}/admin/branding`,
      actionText: hasLogo ? "Edit Branding" : "Upload Logo",
      icon: Palette,
    },
    {
      id: "payment",
      title: "Configure Payment UPI / QR",
      description: "Add your UPI ID and payment QR code to collect tournament entry fees directly to your account.",
      completed: hasPaymentSetup,
      href: `/o/${orgSlug}/admin/branding#payment`,
      actionText: hasPaymentSetup ? "Update Payment" : "Setup UPI / QR",
      icon: CreditCard,
    },
    {
      id: "tournament",
      title: "Create Your First Tournament",
      description: "Launch a competitive esports tournament with custom maps, dates, and prize distribution.",
      completed: hasTournament,
      href: `/o/${orgSlug}/admin/tournaments/new`,
      actionText: hasTournament ? "View Tournaments" : "Create Tournament",
      icon: Trophy,
    },
    {
      id: "team",
      title: "Invite Staff & Co-Organizers",
      description: "Add admins and moderators to help verify payments and manage match scoreboards.",
      completed: hasTeamMembers,
      href: `/o/${orgSlug}/admin/team`,
      actionText: hasTeamMembers ? "Manage Staff" : "Invite Members",
      icon: Users2,
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const [isExpanded, setIsExpanded] = useState(progressPercent < 100);

  // If 100% completed, don't display unless manually opened
  if (progressPercent === 100) {
    return null;
  }

  return (
    <div className="glass-card mb-8 border border-zinc-800 bg-zinc-950/80 rounded-xl overflow-hidden shadow-2xl">
      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-900 bg-gradient-to-r from-zinc-900/60 to-transparent">
        <div className="flex items-center gap-3">
          <div
            className="p-2.5 rounded-lg border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `${primaryColor}15`,
              borderColor: `${primaryColor}30`,
              color: primaryColor,
            }}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold uppercase tracking-wider text-white flex items-center gap-2">
              Organization Launch Checklist
              <span
                className="text-[10px] font-mono px-2 py-0.5 rounded font-bold"
                style={{
                  backgroundColor: `${primaryColor}20`,
                  color: primaryColor,
                }}
              >
                {completedCount}/{steps.length} Completed ({progressPercent}%)
              </span>
            </h2>
            <p className="text-xs text-zinc-400 font-sans mt-0.5">
              Complete these steps to fully activate your white-label portal for <strong>{orgName}</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Mini progress bar */}
          <div className="w-28 bg-zinc-900 rounded-full h-2 overflow-hidden border border-zinc-800 hidden sm:block">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: primaryColor,
              }}
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-mono text-zinc-400 hover:text-white"
          >
            {isExpanded ? (
              <span className="flex items-center gap-1">Collapse <ChevronUp className="h-4 w-4" /></span>
            ) : (
              <span className="flex items-center gap-1">Expand <ChevronDown className="h-4 w-4" /></span>
            )}
          </Button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  step.completed
                    ? "bg-zinc-900/30 border-zinc-800/80 text-zinc-400"
                    : "bg-zinc-900/70 border-zinc-700/80 shadow-lg text-white"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="p-2 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    {step.completed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                        <Circle className="h-3.5 w-3.5" /> Pending
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-xs uppercase tracking-wider text-white">
                      {step.title}
                    </h3>
                    <p className="text-[11px] text-zinc-400 leading-relaxed mt-1 font-sans">
                      {step.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-zinc-800/80">
                  <Link href={step.href} className="block">
                    <Button
                      size="sm"
                      variant={step.completed ? "outline" : "default"}
                      className={`w-full text-xs font-bold uppercase tracking-wider gap-1.5 ${
                        step.completed
                          ? "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                          : "text-white shadow-md"
                      }`}
                      style={!step.completed ? { backgroundColor: primaryColor } : undefined}
                    >
                      {step.actionText} <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
