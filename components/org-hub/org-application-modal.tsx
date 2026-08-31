"use client";

import { useState, useTransition } from "react";
import {
  X,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Clock,
  Check,
  Building2,
  Globe,
  Mail,
  Phone,
  Gamepad2,
  Sparkles,
  Shield,
  Zap,
  Lock,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyForOrgDeal } from "@/app/actions/org-billing";
import Link from "next/link";

interface OrgApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlanId?: string;
  whatsappNumber?: string;
}

const CREDIT_OPTIONS = [
  { id: "1_credit", name: "1 Credit", price: "₹200", subtitle: "₹200 / event", credits: 1, badge: null },
  { id: "3_credits", name: "3 Credits", price: "₹600", subtitle: "₹200 / event", credits: 3, badge: null },
  { id: "5_credits", name: "5 Credits", price: "₹750", subtitle: "₹150 / event", credits: 5, badge: "25% OFF", isPopular: true },
  { id: "10_credits", name: "10 Credits", price: "₹1,500", subtitle: "₹150 / event", credits: 10, badge: "Best Value" },
  { id: "custom_pack", name: "Custom Volume", price: "Custom Quote", subtitle: "Enterprise", credits: 0, badge: "Bespoke" },
];

export function OrgApplicationModal({
  isOpen,
  onClose,
  initialPlanId = "5_credits",
  whatsappNumber = "919724768500",
}: OrgApplicationModalProps) {
  const [isPending, startTransition] = useTransition();
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(initialPlanId);
  const [errorMsg, setErrorMsg] = useState("");
  const [slugPreview, setSlugPreview] = useState("");

  if (!isOpen) return null;

  const currentOption = CREDIT_OPTIONS.find((c) => c.id === selectedPlan) || CREDIT_OPTIONS[2];
  const isEnterprise = selectedPlan === "custom_pack";
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");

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
        setErrorMsg(err.message || "Failed to submit application. Please check details and try again.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200">
      {/* Modal Container: Bottom Sheet Drawer on Mobile, Split 2-Panel Card on Desktop */}
      <div className="w-full max-w-4xl rounded-t-[28px] sm:rounded-3xl border-t sm:border border-zinc-800 bg-[#090a0f] shadow-2xl relative overflow-hidden font-sans max-h-[94vh] sm:max-h-[90vh] flex flex-col md:flex-row">
        
        {/* Mobile Drag Handle Pill */}
        <div className="w-12 h-1.5 bg-zinc-700/60 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20 text-zinc-400 hover:text-white p-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>

        {submittedSuccess ? (
          /* ========================================================================= */
          /* SUCCESS SCREEN (Mobile & Desktop)                                         */
          /* ========================================================================= */
          <div className="w-full p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-6 my-auto">
            <div className="h-20 w-20 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/15 animate-in zoom-in">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div className="space-y-2 max-w-md">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                Application Received Successfully
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Welcome to SkullBreaker
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {isEnterprise
                  ? "Your custom enterprise quote request has been submitted to SuperAdmin. We will contact you via WhatsApp with custom volume details."
                  : `Your organization application is now submitted. Your branded portal will be activated within 2 to 4 hours.`}
              </p>
            </div>

            {slugPreview && (
              <div className="p-3.5 rounded-xl border border-zinc-800 bg-zinc-900/70 text-xs text-zinc-300 font-mono flex items-center gap-2">
                <Globe className="h-4 w-4 text-brand shrink-0" />
                <span className="text-white font-bold">{slugPreview}.skullbreaker.in</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 w-full max-w-sm">
              <Link href="/org/status" className="w-full">
                <Button className="w-full bg-brand hover:bg-brand-hover text-white font-bold text-xs sm:text-sm h-11 rounded-xl gap-2 shadow-lg shadow-brand/25">
                  <Clock className="h-4 w-4" /> Track Status Live
                </Button>
              </Link>
              <Button
                onClick={onClose}
                variant="outline"
                className="w-full border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white text-xs font-semibold h-11 rounded-xl"
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* SPLIT 2-COLUMN MODAL CONTENT                                              */
          /* ========================================================================= */
          <>
            {/* LEFT PANEL (Desktop Overview & Live Summary) */}
            <div className="hidden md:flex md:w-5/12 bg-gradient-to-b from-zinc-950 via-[#0e1017] to-zinc-950 p-6 md:p-8 flex-col justify-between border-r border-zinc-800/80 relative overflow-hidden shrink-0">
              {/* Soft Ambient Radial Light */}
              <div className="absolute top-0 left-0 w-60 h-60 bg-brand/10 rounded-full blur-[90px] pointer-events-none" />

              <div className="space-y-6 relative z-10">
                {/* Brand Header */}
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand/10 border border-brand/20 text-brand text-[10px] font-bold uppercase tracking-wider mb-2">
                    <Building2 className="h-3 w-3" /> Organizer Onboarding
                  </div>
                  <h3 className="text-2xl font-black text-white tracking-tight">
                    Launch Your Portal
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    Set up your branded white-label tournament website in 60 seconds.
                  </p>
                </div>

                {/* Live Subdomain Preview Card */}
                <div className="p-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">
                    Your Subdomain URL Preview
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono text-white bg-black/60 p-2.5 rounded-xl border border-zinc-800 truncate">
                    <Globe className="h-3.5 w-3.5 text-brand shrink-0" />
                    <span className="text-brand font-bold">
                      {slugPreview || "yourname"}
                    </span>
                    <span className="text-zinc-500">.skullbreaker.in</span>
                  </div>
                  <p className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="h-3 w-3" /> Free SSL & Isolated Database
                  </p>
                </div>

                {/* Dynamic Selected Pass Summary */}
                <div className="p-4 rounded-2xl border border-brand/30 bg-brand/5 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand block">
                    Selected Hosting Pass
                  </span>
                  <div className="flex items-baseline justify-between">
                    <h4 className="text-lg font-extrabold text-white">
                      {currentOption.name}
                    </h4>
                    <span className="text-base font-black text-brand">
                      {currentOption.price}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {currentOption.subtitle}
                  </p>
                </div>

                {/* Key Guarantees List */}
                <div className="space-y-2.5 text-xs text-zinc-300 pt-1">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span><strong>0% Commission</strong> • Direct UPI to your bank</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-amber-400 shrink-0" />
                    <span><strong>Live OBS Overlays</strong> • Standings & MVP fraggers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-blue-400 shrink-0" />
                    <span><strong>Credits Never Expire</strong> • Lifetime validity</span>
                  </div>
                </div>
              </div>

              {/* Bottom Support Link */}
              <div className="pt-4 border-t border-zinc-800/80 text-[11px] text-zinc-400 flex items-center justify-between relative z-10">
                <span>Need help with setup?</span>
                <a
                  href={`https://wa.me/${cleanPhone}?text=Hi%20SkullBreaker,%20I%20have%20questions%20about%20organization%20onboarding.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline inline-flex items-center gap-1 font-semibold"
                >
                  <MessageSquare className="h-3 w-3" /> WhatsApp
                </a>
              </div>
            </div>

            {/* RIGHT PANEL (Interactive Form for Both Mobile & Desktop) */}
            <div className="w-full md:w-7/12 p-5 sm:p-7 md:p-8 overflow-y-auto max-h-[85vh] sm:max-h-[90vh]">
              {/* Mobile Header (Hidden on Desktop) */}
              <div className="md:hidden mb-4 space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand/10 border border-brand/20 text-brand text-[10px] font-bold uppercase tracking-wider">
                  <Building2 className="h-3 w-3" /> Organizer Onboarding
                </div>
                <h3 className="text-xl font-black text-white tracking-tight">
                  Launch Your Tournament Portal
                </h3>
                <p className="text-xs text-zinc-400">
                  Flat ₹150 - ₹200 / event. Direct UPI payments to your bank.
                </p>
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-900/50 text-red-300 text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 text-left">
                {/* Section 1: Organization Identity */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="org-name" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-brand" />
                        <span>Organization / Brand</span> <span className="text-brand">*</span>
                      </Label>
                      <Input
                        id="org-name"
                        name="name"
                        required
                        placeholder="e.g. GodLike Esports"
                        className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5 placeholder:text-zinc-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="org-slug" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-brand" />
                        <span>Subdomain</span> <span className="text-brand">*</span>
                      </Label>
                      <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900/90 overflow-hidden focus-within:border-brand h-11">
                        <input
                          id="org-slug"
                          name="slug"
                          required
                          placeholder="godlike"
                          value={slugPreview}
                          onChange={(e) => setSlugPreview(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                          className="w-full bg-transparent border-0 px-3 py-2 text-white text-xs sm:text-sm outline-none placeholder-zinc-500 font-mono"
                        />
                        <span className="px-2.5 text-[11px] text-zinc-500 font-mono bg-zinc-950/90 border-l border-zinc-800/80 h-full flex items-center shrink-0">
                          .skullbreaker.in
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mobile-only URL Live Pill */}
                  <div className="md:hidden flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 bg-zinc-900/60 px-3 py-1.5 rounded-lg border border-zinc-800/60 truncate">
                    <Globe className="h-3 w-3 text-brand shrink-0" />
                    <span>https://{slugPreview || "yourname"}.skullbreaker.in</span>
                  </div>
                </div>

                {/* Section 2: Contact & Title Focus */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-email" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-brand" />
                      <span>Contact Email</span> <span className="text-brand">*</span>
                    </Label>
                    <Input
                      id="org-email"
                      name="contact_email"
                      type="email"
                      required
                      placeholder="contact@yourorg.com"
                      className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5 placeholder:text-zinc-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="org-phone" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-emerald-400" />
                      <span>WhatsApp Number</span> <span className="text-brand">*</span>
                    </Label>
                    <Input
                      id="org-phone"
                      name="contact_phone"
                      required
                      placeholder="919876543210"
                      className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs sm:text-sm h-11 rounded-xl px-3.5 placeholder:text-zinc-500 font-mono"
                    />
                  </div>
                </div>

                {/* Section 3: Game Focus */}
                <div className="space-y-1.5">
                  <Label htmlFor="org-game" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-purple-400" />
                    <span>Primary Game Title</span>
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

                {/* Section 4: Initial Credits Selection */}
                <div className="space-y-2 pt-1">
                  <Label className="text-xs font-semibold text-zinc-300 flex items-center justify-between">
                    <span>Choose Starting Tournament Pass</span>
                    <span className="text-[11px] text-zinc-500 font-normal">Credits never expire</span>
                  </Label>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CREDIT_OPTIONS.map((opt) => {
                      const isSelected = selectedPlan === opt.id;
                      const isCustom = opt.id === "custom_pack";

                      return (
                        <button
                          type="button"
                          key={opt.id}
                          onClick={() => setSelectedPlan(opt.id)}
                          className={`p-2.5 sm:p-3 rounded-xl text-left border transition-all flex flex-col justify-between relative min-h-[66px] ${
                            isSelected
                              ? isCustom
                                ? "border-purple-500 bg-purple-950/40 shadow-sm ring-1 ring-purple-500"
                                : "border-brand bg-brand/10 shadow-sm ring-1 ring-brand"
                              : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                          }`}
                        >
                          {opt.badge && (
                            <span className={`absolute -top-2 right-2 px-1.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-bold shadow-sm ${
                              isCustom
                                ? "bg-purple-600 text-white"
                                : opt.badge.includes("OFF")
                                ? "bg-emerald-500 text-white"
                                : "bg-brand text-white"
                            }`}>
                              {opt.badge}
                            </span>
                          )}
                          <div className="flex items-center justify-between mb-0.5">
                            <span className={`text-xs font-bold ${isSelected ? "text-white" : "text-zinc-300"}`}>
                              {opt.name}
                            </span>
                            {isSelected && <Check className={`h-3.5 w-3.5 shrink-0 ${isCustom ? "text-purple-400" : "text-brand"}`} />}
                          </div>
                          <div>
                            <span className="text-xs sm:text-sm font-black text-white">{opt.price}</span>
                            <span className="text-[10px] text-zinc-400 block">{opt.subtitle}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional Custom Notes for Enterprise */}
                {isEnterprise && (
                  <div className="space-y-1.5 animate-in fade-in pt-1">
                    <Label htmlFor="custom-notes" className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                      <span>Custom Event Volume / Festival Requirements</span>
                    </Label>
                    <Textarea
                      id="custom-notes"
                      name="custom_notes"
                      placeholder="e.g. We are running an inter-college esports tournament with 25+ matches across 4 days..."
                      className="bg-zinc-900/90 border-zinc-800 focus:border-brand text-white text-xs rounded-xl min-h-[65px] placeholder:text-zinc-500"
                    />
                  </div>
                )}

                {/* Submit Action */}
                <div className="pt-2 space-y-2">
                  <Button
                    type="submit"
                    disabled={isPending}
                    className={`w-full font-bold text-xs sm:text-sm h-12 rounded-xl shadow-lg gap-2 transition-all ${
                      isEnterprise
                        ? "bg-purple-600 hover:bg-purple-500 text-white shadow-purple-600/25"
                        : "bg-brand hover:bg-brand-hover text-white shadow-brand/25"
                    }`}
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Submitting Application...
                      </>
                    ) : isEnterprise ? (
                      <>
                        Request Custom Volume Quote <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Submit & Launch Portal <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
                    <Shield className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>0% Commission • No upfront payment needed today</span>
                  </div>
                </div>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
