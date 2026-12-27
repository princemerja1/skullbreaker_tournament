"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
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
  const [mounted, setMounted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!mounted || !isOpen || !selectedPlan) return null;

  // Generate UPI QR Code URL
  const upiQrUrl = `upi://pay?pa=${platformUpiId}&pn=CHARUSAT%20SPOURAL%20Esports&am=${selectedPlan.price_inr}&cu=INR&tn=Org%20${orgSlug}%20${selectedPlan.id}`;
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

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center p-4 overflow-y-auto font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 md:p-8 relative shadow-2xl my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-zinc-900 transition-colors cursor-pointer"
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
              className="bg-brand text-white font-bold uppercase tracking-wider text-xs px-6 rounded-xl"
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

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 flex flex-col items-center gap-3 mb-5">
              <div className="p-2 bg-white rounded-lg shadow-md">
                <img
                  src={qrApiUrl}
                  alt="UPI Payment QR"
                  className="w-36 h-36 object-contain"
                />
              </div>
              <div className="text-center">
                <p className="text-xs font-mono text-zinc-300">
                  UPI ID: <span className="text-white font-bold">{platformUpiId}</span>
                </p>
                <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                  Scan with GPay, PhonePe, Paytm, or any UPI app
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="payment_utr" className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono">
                  12-Digit UTR / Transaction ID *
                </Label>
                <Input
                  id="payment_utr"
                  name="payment_utr"
                  required
                  placeholder="e.g. 523498172034"
                  maxLength={20}
                  className="bg-zinc-900 border-zinc-700 text-white font-mono text-xs"
                />
                <p className="text-[10px] text-zinc-500 font-mono">
                  Found in your UPI payment receipt details
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="payment_screenshot_url" className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono">
                  Payment Screenshot URL (Optional)
                </Label>
                <Input
                  id="payment_screenshot_url"
                  name="payment_screenshot_url"
                  type="url"
                  placeholder="https://imgur.com/... or Google Drive link"
                  className="bg-zinc-900 border-zinc-700 text-white font-mono text-xs"
                />
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider text-xs h-10 gap-2 rounded-xl shadow-md shadow-brand/20 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> Submit Payment for Approval
                  </>
                )}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
