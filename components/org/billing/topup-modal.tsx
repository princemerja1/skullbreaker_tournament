"use client";

import { useState, useTransition } from "react";
import { X, QrCode, Upload, CheckCircle2, Loader2, IndianRupee, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitCreditTopUpRequest } from "@/app/actions/org-billing";
import { formatCurrency } from "@/lib/utils";
import type { PrepaidPlan } from "@/types/org";

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  orgSlug: string;
  selectedPlan: PrepaidPlan | null;
  platformUpiId?: string;
}

export function TopUpModal({
  isOpen,
  onClose,
  orgSlug,
  selectedPlan,
  platformUpiId = "princemerja@yesfam",
}: TopUpModalProps) {
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen || !selectedPlan) return null;

  // Generate UPI QR Code URL
  const upiQrUrl = `upi://pay?pa=${platformUpiId}&pn=SkullBreaker%20Esports&am=${selectedPlan.price_inr}&cu=INR&tn=Org%20${orgSlug}%20${selectedPlan.id}`;
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    upiQrUrl
  )}`;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    const formData = new FormData(e.currentTarget);
    formData.append("org_slug", orgSlug);
    formData.append("plan_id", selectedPlan.id);

    startTransition(async () => {
      try {
        await submitCreditTopUpRequest(formData);
        setSubmitted(true);
      } catch (err: any) {
        setErrorMsg(err?.message || "Failed to submit topup request.");
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="glass-card max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 md:p-8 relative shadow-2xl animate-scale-in my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-zinc-900 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="text-center py-6 space-y-4">
            <div className="h-14 w-14 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold uppercase tracking-wider text-white">
              Payment Submitted!
            </h3>
            <p className="text-xs text-zinc-400 font-sans leading-relaxed">
              Your top-up for <span className="text-brand font-bold">{selectedPlan.name} (+{selectedPlan.tournament_credits} Credits)</span> is pending Super Admin review. Your wallet will be credited shortly.
            </p>
            <Button
              onClick={onClose}
              className="bg-brand text-white font-bold uppercase tracking-wider text-xs px-6"
            >
              Done
            </Button>
          </div>
        ) : (
          <div>
            <div className="mb-4">
              <span className="text-[10px] font-bold text-brand uppercase tracking-widest font-mono">
                Top Up Tournament Credits
              </span>
              <h3 className="text-xl font-bold uppercase text-white tracking-wider mt-0.5">
                {selectedPlan.name}
              </h3>
              <p className="text-xs text-zinc-400 font-mono">
                Amount to Pay: <span className="text-emerald-400 font-bold">{formatCurrency(selectedPlan.price_inr)}</span> for +{selectedPlan.tournament_credits} Credits
              </p>
            </div>

            {errorMsg && (
              <div className="mb-3 p-2.5 rounded bg-red-950/40 border border-red-900/50 text-red-400 text-xs font-mono">
                {errorMsg}
              </div>
            )}

            {/* QR Code Container */}
            <div className="bg-zinc-900/80 p-4 rounded-xl border border-zinc-800 text-center mb-4 space-y-2">
              <div className="bg-white p-2.5 rounded-lg inline-block shadow-lg">
                <img src={qrApiUrl} alt="UPI QR Code" className="h-36 w-36 mx-auto" />
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">
                Scan with Google Pay / PhonePe / Paytm
              </p>
              <div className="bg-zinc-950 p-1.5 rounded border border-zinc-800 text-[11px] font-mono text-zinc-300 select-all">
                UPI ID: <span className="text-brand font-bold">{platformUpiId}</span>
              </div>
            </div>

            {/* Verification Form */}
            <form onSubmit={handleSubmit} className="space-y-3 font-sans">
              <div className="space-y-1">
                <Label htmlFor="payment_utr" className="text-xs text-zinc-300">
                  UPI Ref / UTR Number *
                </Label>
                <Input
                  id="payment_utr"
                  name="payment_utr"
                  required
                  placeholder="e.g. 423589214782"
                  className="bg-zinc-900 border-zinc-800 text-white font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="screenshot_file" className="text-xs text-zinc-300">
                  Payment Screenshot (Optional)
                </Label>
                <Input
                  id="screenshot_file"
                  name="screenshot_file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="bg-zinc-900 border-zinc-800 text-xs text-zinc-400"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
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
                  className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs px-5"
                >
                  {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                  Submit Top-Up
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
