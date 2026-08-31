"use client";

import { useState, useTransition } from "react";
import { ArrowRight, CheckCircle2, X, Loader2, Clock, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyForOrgDeal } from "@/app/actions/org-billing";

interface OrgApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlanId?: string;
}

const PLAN_OPTIONS = [
  { id: "starter_pack", name: "Starter", price: "₹999", credits: "2 Events" },
  { id: "pro_pack", name: "Pro Series", price: "₹2,199", credits: "5 Events", popular: true },
  { id: "elite_pack", name: "Elite", price: "₹3,999", credits: "10 Events" },
  { id: "custom_pack", name: "Custom Enterprise", price: "Tailored", credits: "Custom Volume" },
];

export function OrgApplicationModal({
  isOpen,
  onClose,
  initialPlanId = "pro_pack",
}: OrgApplicationModalProps) {
  const [isPending, startTransition] = useTransition();
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(initialPlanId);
  const [errorMsg, setErrorMsg] = useState("");
  const [slugPreview, setSlugPreview] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const formData = new FormData(e.currentTarget);
    formData.append("plan_id", selectedPlan);

    startTransition(async () => {
      try {
        await applyForOrgDeal(formData);
        setSubmittedSuccess(true);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to submit application.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="max-w-2xl w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 relative shadow-2xl animate-scale-in font-sans my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-white p-2 rounded-xl hover:bg-zinc-900 transition-colors"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {submittedSuccess ? (
          <div className="text-center py-8 space-y-5">
            <div className="h-16 w-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-white">
                Application Received
              </h3>
              <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                {selectedPlan === "custom_pack"
                  ? "Your custom enterprise application has been sent to our SuperAdmin team. We will review your custom event specifications and reach out via WhatsApp/email."
                  : "Your organization profile has been submitted. Our operations team will review your application and activate your portal within 2 to 4 hours."}
              </p>
            </div>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                onClick={onClose}
                variant="outline"
                className="w-full sm:w-auto border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white text-xs font-semibold px-6 h-11 rounded-xl"
              >
                Close Window
              </Button>
              <Link href="/org/status" className="w-full sm:w-auto">
                <Button
                  className="w-full bg-brand hover:bg-brand-hover text-white font-semibold text-xs px-6 h-11 rounded-xl gap-2 shadow-md shadow-brand/20"
                >
                  <Clock className="h-4 w-4" /> Track Status Live
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Modal Header */}
            <div>
              <span className="text-xs font-semibold text-brand uppercase tracking-wider">
                Organizer Onboarding
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                {selectedPlan === "custom_pack" ? "Request Custom Enterprise Quote" : "Launch your organization portal"}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                {selectedPlan === "custom_pack"
                  ? "Tailored tournament credit volume, custom domain mapping, and bespoke stream graphics."
                  : "Set up your brand and get your white-label tournament domain."}
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-900/50 text-red-300 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 text-left">
              {/* Row 1: Org Name & Subdomain */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="org-name" className="text-xs font-semibold text-zinc-200">
                    Organization / Brand Name <span className="text-brand">*</span>
                  </Label>
                  <Input
                    id="org-name"
                    name="name"
                    required
                    placeholder="e.g. GodLike Esports, Nexus Arena"
                    className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-slug" className="text-xs font-semibold text-zinc-200">
                    Preferred Subdomain <span className="text-brand">*</span>
                  </Label>
                  <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900/90 overflow-hidden focus-within:border-brand">
                    <input
                      id="org-slug"
                      name="slug"
                      required
                      placeholder="godlike"
                      value={slugPreview}
                      onChange={(e) => setSlugPreview(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                      className="w-full bg-transparent border-0 px-3.5 py-2.5 text-white text-xs sm:text-sm outline-none placeholder-zinc-500"
                    />
                    <span className="px-3 text-xs text-zinc-500 font-mono bg-zinc-950/80 border-l border-zinc-800/80 h-11 flex items-center shrink-0">
                      .skullbreaker.in
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="org-email" className="text-xs font-semibold text-zinc-200">
                    Contact Email <span className="text-brand">*</span>
                  </Label>
                  <Input
                    id="org-email"
                    name="contact_email"
                    type="email"
                    required
                    placeholder="contact@yourorg.com"
                    className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="org-phone" className="text-xs font-semibold text-zinc-200">
                    WhatsApp Phone Number <span className="text-brand">*</span>
                  </Label>
                  <Input
                    id="org-phone"
                    name="contact_phone"
                    required
                    placeholder="+91 98765 43210"
                    className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5"
                  />
                </div>
              </div>

              {/* Row 3: Game Focus */}
              <div className="space-y-2">
                <Label htmlFor="org-game" className="text-xs font-semibold text-zinc-200">
                  Primary Competitive Game
                </Label>
                <select
                  id="org-game"
                  name="game_focus"
                  className="w-full bg-zinc-900/90 border border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5 outline-none cursor-pointer"
                  defaultValue="BGMI (Battlegrounds Mobile India)"
                >
                  <option value="BGMI">BGMI (Battlegrounds Mobile India)</option>
                  <option value="Free Fire MAX">Free Fire MAX</option>
                  <option value="Valorant">Valorant PC</option>
                  <option value="Call of Duty Mobile">Call of Duty Mobile</option>
                  <option value="Multi-Game Esports">Multi-Game Esports</option>
                </select>
              </div>

              {/* Row 4: Pass Selection (with Custom Enterprise option) */}
              <div className="space-y-2.5 pt-1">
                <Label className="text-xs font-semibold text-zinc-200">
                  Choose Plan Tier
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PLAN_OPTIONS.map((plan) => {
                    const isSelected = selectedPlan === plan.id;
                    return (
                      <button
                        type="button"
                        key={plan.id}
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`p-3 rounded-xl text-left border transition-all flex flex-col justify-between relative ${
                          isSelected
                            ? "border-brand bg-brand/10 shadow-sm"
                            : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                        }`}
                      >
                        {plan.popular && (
                          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-brand text-white shadow-sm">
                            Popular
                          </span>
                        )}
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs font-bold ${isSelected ? "text-white" : "text-zinc-300"}`}>
                            {plan.name}
                          </span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-brand shrink-0" />}
                        </div>
                        <div className="flex flex-col mt-0.5">
                          <span className="text-xs font-bold text-white">{plan.price}</span>
                          <span className="text-[10px] text-zinc-400">{plan.credits}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Custom Notes for Enterprise */}
              {selectedPlan === "custom_pack" && (
                <div className="space-y-2 animate-in fade-in pt-1">
                  <Label htmlFor="custom-notes" className="text-xs font-semibold text-zinc-200">
                    Custom Event Requirements / Expected Volume (Optional)
                  </Label>
                  <Textarea
                    id="custom-notes"
                    name="custom_notes"
                    placeholder="e.g. We are running an annual college festival tournament with 25+ matches across 4 days and require custom broadcast graphics and domain setup..."
                    className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs rounded-xl min-h-[70px]"
                  />
                </div>
              )}

              {/* Submit Action */}
              <div className="pt-2 space-y-2.5">
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-brand hover:bg-brand-hover text-white font-semibold text-sm h-12 rounded-xl shadow-lg shadow-brand/20 gap-2 transition-all"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Submitting Application...
                    </>
                  ) : selectedPlan === "custom_pack" ? (
                    <>
                      Request Enterprise Quote <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Submit Application <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <p className="text-xs text-zinc-500 text-center">
                  No upfront payment required. Your account will be activated and verified by SuperAdmin.
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
