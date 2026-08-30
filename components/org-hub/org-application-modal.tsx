"use client";

import { useState, useTransition } from "react";
import { Sparkles, ArrowRight, CheckCircle2, X, Loader2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applyForOrgDeal } from "@/app/actions/org-billing";

interface OrgApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlanId?: string;
}

export function OrgApplicationModal({
  isOpen,
  onClose,
  initialPlanId = "pro_pack",
}: OrgApplicationModalProps) {
  const [isPending, startTransition] = useTransition();
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(initialPlanId);
  const [errorMsg, setErrorMsg] = useState("");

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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass-card max-w-lg w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 md:p-8 relative shadow-2xl animate-scale-in font-sans my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-zinc-900 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {submittedSuccess ? (
          <div className="text-center py-6 space-y-4">
            <div className="h-16 w-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-2xl font-bold uppercase tracking-wide text-white">
              Application Submitted!
            </h3>
            <p className="text-xs text-zinc-400 font-sans max-w-sm mx-auto leading-relaxed">
              Your organization deal has been registered. Our operations team will review your application and activate your portal within <span className="text-brand font-bold">2–4 hours</span>.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                onClick={onClose}
                variant="outline"
                className="border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-white text-xs font-bold uppercase tracking-wider px-6"
              >
                Close & Return
              </Button>
              <Link href="/org/status">
                <Button
                  className="bg-brand text-white font-bold uppercase tracking-wider text-xs px-6 gap-1.5"
                >
                  <Clock className="h-3.5 w-3.5" /> Track Status Live
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-6">
              <div className="flex items-center gap-2 text-brand text-xs font-bold uppercase tracking-widest font-mono mb-1">
                <Sparkles className="h-4 w-4" /> Instant Setup
              </div>
              <h3 className="text-2xl font-extrabold uppercase text-white tracking-wide">
                Launch Your Org Portal
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Fill in your details. You'll get full white-label admin access once verified.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-900/50 text-red-400 text-xs font-mono">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Selected Plan */}
              <div className="space-y-1.5">
                <Label className="text-xs text-zinc-300">Selected Prepaid Pass</Label>
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-brand font-mono font-bold focus:outline-none focus:border-brand"
                >
                  <option value="starter_pack">Starter Pass (2 Tournaments • ₹999)</option>
                  <option value="pro_pack">Pro Series Pack (5 Tournaments • ₹2,199)</option>
                  <option value="elite_pack">Elite League Pass (10 Tournaments • ₹3,999)</option>
                  <option value="custom_pack">Custom Enterprise (Bulk Credits • Custom Quote)</option>
                </select>
              </div>

              {/* Org Name */}
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs text-zinc-300">
                  Organization Name *
                </Label>
                <Input
                  id="name"
                  name="name"
                  required
                  placeholder="e.g. Phoenix Esports"
                  className="bg-zinc-900 border-zinc-800 text-white text-xs"
                />
              </div>

              {/* Subdomain */}
              <div className="space-y-1.5">
                <Label htmlFor="slug" className="text-xs text-zinc-300">
                  Desired Subdomain *
                </Label>
                <div className="flex items-center gap-1.5">
                  <Input
                    id="slug"
                    name="slug"
                    required
                    placeholder="phoenix"
                    className="bg-zinc-900 border-zinc-800 text-white font-mono text-xs flex-1"
                  />
                  <span className="text-xs text-zinc-500 font-mono">.skullbreaker.in</span>
                </div>
              </div>

              {/* Contact Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="contact_email" className="text-xs text-zinc-300">
                    Admin Email *
                  </Label>
                  <Input
                    id="contact_email"
                    name="contact_email"
                    type="email"
                    required
                    placeholder="admin@phoenix.gg"
                    className="bg-zinc-900 border-zinc-800 text-white text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact_phone" className="text-xs text-zinc-300">
                    WhatsApp Number *
                  </Label>
                  <Input
                    id="contact_phone"
                    name="contact_phone"
                    required
                    placeholder="+91 98765 43210"
                    className="bg-zinc-900 border-zinc-800 text-white text-xs"
                  />
                </div>
              </div>

              {/* Primary Game */}
              <div className="space-y-1.5">
                <Label htmlFor="game_focus" className="text-xs text-zinc-300">
                  Primary Title / Focus
                </Label>
                <Input
                  id="game_focus"
                  name="game_focus"
                  placeholder="e.g. BGMI, Free Fire, Valorant"
                  className="bg-zinc-900 border-zinc-800 text-white text-xs"
                />
              </div>

              <div className="pt-3 border-t border-zinc-800 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onClose}
                  className="text-zinc-400 hover:text-white text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs px-6"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <ArrowRight className="h-4 w-4 mr-2" />
                  )}
                  Submit Application
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
