"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Search, ShieldAlert, Sparkles, Clock, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractWhatsAppLink } from "@/lib/utils";
import Link from "next/link";

interface LiveVerificationProps {
  teamId: string;
  initialStatus: string;
  tournamentId: string;
  teamName: string;
  whatsappGroupLink: string | null;
  autoVerify?: boolean;
  orgSlug?: string | null;
  isMultiStage?: boolean;
}

export function LiveVerification({
  teamId,
  initialStatus,
  tournamentId,
  teamName,
  whatsappGroupLink,
  autoVerify = true,
  orgSlug = null,
  isMultiStage = false,
}: LiveVerificationProps) {
  const cleanWhatsAppLink = extractWhatsAppLink(whatsappGroupLink);
  const [status, setStatus] = useState<"verifying" | "verified" | "manual" | "error">(
    initialStatus === "verified" ? "verified" : (autoVerify ? "verifying" : "manual")
  );
  const [currentStep, setCurrentStep] = useState(1);
  const [failReason, setFailReason] = useState<string | null>(
    autoVerify ? null : "Auto-verification is disabled for this tournament. An organizer will manually verify your registration soon."
  );
  const [regId, setRegId] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [extracted, setExtracted] = useState<{ transactionId?: string; amount?: number } | null>(null);

  useEffect(() => {
    if (initialStatus === "verified") {
      setStatus("verified");
      return;
    }

    if (!autoVerify) {
      // Trigger verify-payment API in background to create notification logs
      fetch("/api/register/verify-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ teamId }),
      }).catch((err) => console.error("Error triggering verification in background:", err));
      return;
    }

    let isMounted = true;
    
    // Simulate step progression visually to look deliberate and premium
    const stepInterval = setInterval(() => {
      if (status === "verifying" && currentStep < 3) {
        setCurrentStep((prev) => prev + 1);
      }
    }, 2500);

    async function verify() {
      try {
        const response = await fetch("/api/register/verify-payment", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ teamId }),
        });

        const data = await response.json();

        // Add a slight artificial delay so the user can visually register the steps
        await new Promise((resolve) => setTimeout(resolve, 1500));

        if (!isMounted) return;

        if (response.ok && data.success) {
          setExtracted(data.extractedDetails);
          if (data.status === "verified") {
            setRegId(data.registrationId);
            setSlot(data.roomSlot);
            setCurrentStep(3);
            setStatus("verified");
          } else {
            setFailReason(data.reason || "Manual verification required.");
            setStatus("manual");
          }
        } else {
          setFailReason(data.error || "Verification service temporarily unavailable.");
          setStatus("manual");
        }
      } catch (err) {
        console.error("Verification error:", err);
        if (isMounted) {
          setFailReason("Network error. Your registration is safe in our system.");
          setStatus("manual");
        }
      }
    }

    verify();

    return () => {
      isMounted = false;
      clearInterval(stepInterval);
    };
  }, [teamId, initialStatus]);

  return (
    <div className="space-y-6">
      {status === "verifying" && (
        <div className="glass-card border border-zinc-800 rounded-xl p-8 shadow-2xl relative overflow-hidden">
          {/* Scanning light animation */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent animate-[pulse_1.5s_infinite] shadow-[0_0_8px_var(--brand)]" />
          
          <div className="text-center space-y-6">
            <div className="relative inline-flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border border-brand/20 flex items-center justify-center bg-brand/5 relative">
                <Loader2 className="h-8 w-8 text-brand animate-spin" />
                <span className="absolute inline-flex h-full w-full rounded-full bg-brand/10 animate-ping opacity-35" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black tracking-wider text-white">Auto-Verifying Payment</h3>
              <p className="text-sm text-zinc-400 max-w-sm mx-auto font-sans">
                Our AI-powered system is matching your payment screenshot with our bank confirmation email.
              </p>
              <p className="text-[11px] text-zinc-500 font-sans italic">
                Auto-verification speed takes time based on network speed.
              </p>
            </div>

            {/* Stepper tracker */}
            <div className="max-w-xs mx-auto text-left space-y-4 pt-4 border-t border-zinc-900">
              {/* Step 1 */}
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  currentStep >= 1 ? "bg-brand text-white glow-brand" : "bg-zinc-800 text-zinc-500"
                }`}>
                  {currentStep > 1 ? <Check className="h-3 w-3" /> : "1"}
                </div>
                <div>
                  <p className={`text-xs font-bold ${currentStep >= 1 ? "text-white" : "text-zinc-500"}`}>
                    Analyzing receipt screenshot
                  </p>
                  <p className="text-[10px] text-zinc-500 font-sans">Gemini OCR extracting transaction ID & amount</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  currentStep >= 2 ? "bg-brand text-white glow-brand" : "bg-zinc-800 text-zinc-500"
                }`}>
                  {currentStep > 2 ? <Check className="h-3 w-3" /> : "2"}
                </div>
                <div>
                  <p className={`text-xs font-bold ${currentStep >= 2 ? "text-white" : "text-zinc-500"}`}>
                    Checking FamPay notifications
                  </p>
                  <p className="text-[10px] text-zinc-500 font-sans">Searching server mailbox for confirmation matching ID</p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  currentStep >= 3 ? "bg-brand text-white glow-brand" : "bg-zinc-800 text-zinc-500"
                }`}>
                  "3"
                </div>
                <div>
                  <p className={`text-xs font-bold ${currentStep >= 3 ? "text-white" : "text-zinc-500"}`}>
                    Finalizing Registration
                  </p>
                  <p className="text-[10px] text-zinc-500 font-sans">Generating slot assignment and registration sequence</p>
                </div>
              </div>
            </div>

            <div className="pt-2 text-[10px] font-mono text-zinc-500">
              Please do not refresh or close this tab...
            </div>
          </div>
        </div>
      )}

      {status === "verified" && (
        <div className="glass-card border border-green-500/30 bg-green-500/5 rounded-xl p-8 shadow-2xl relative">
          <div className="absolute top-3 right-3 text-[10px] bg-green-500/20 text-green-400 font-bold px-2 py-0.5 rounded-full border border-green-500/20 flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Auto-Verified
          </div>

          <div className="text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(34,197,94,0.2)]">
              <Check className="h-8 w-8 text-green-400" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-green-400 tracking-wider">Registration Successful!</h2>
              <p className="text-xs text-zinc-400 font-sans">Payment confirmed instantly. Your slot has been secured.</p>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 px-6 bg-zinc-950/80 rounded-xl border border-zinc-900">
              <div className="text-left">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Registration ID</p>
                <p className="font-mono text-sm text-brand font-black mt-0.5">{regId || "VERIFIED"}</p>
              </div>
              <div className="text-right border-l border-zinc-900 pl-4">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                  {isMultiStage ? "Group Slot" : "Room Slot"}
                </p>
                <p className="text-sm text-green-400 font-black mt-0.5">
                  {slot
                    ? `Slot ${slot}`
                    : isMultiStage
                    ? "Per Group Draw"
                    : "Confirmed"}
                </p>
              </div>
            </div>

            {extracted?.transactionId && (
              <div className="text-xs text-zinc-500 font-mono">
                Matched Transaction ID: <span className="text-zinc-400 select-all font-bold">{extracted.transactionId}</span>
              </div>
            )}

            {cleanWhatsAppLink && (
              <div className="rounded-xl border border-[#25D366]/30 bg-[#25D366]/5 p-5 text-center shadow-[0_0_15px_rgba(37,211,102,0.05)]">
                <h3 className="text-sm font-bold text-white mb-1 uppercase tracking-wider">Join Official WhatsApp Group</h3>
                <p className="text-[11px] text-zinc-400 mb-4 font-sans">
                  All match schedules, custom room ID & passwords will be shared exclusively in the group.
                </p>
                <a href={cleanWhatsAppLink} target="_blank" rel="noopener noreferrer">
                  <Button className="w-full bg-[#25D366] hover:bg-[#1DA851] text-black font-bold uppercase tracking-wider gap-2 text-xs py-5">
                    <MessageCircle className="h-4.5 w-4.5" /> Join WhatsApp Group
                  </Button>
                </a>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center pt-2">
              <Link href={orgSlug ? `/o/${orgSlug}` : "/profile"} className="flex-1">
                <Button className="w-full bg-brand hover:bg-brand-hover text-white text-xs uppercase tracking-wider font-bold">
                  {orgSlug ? "Org Home" : "View Profile"}
                </Button>
              </Link>
              <Link href={orgSlug ? `/o/${orgSlug}/tournaments` : "/tournaments"} className="flex-1">
                <Button variant="outline" className="w-full text-xs uppercase tracking-wider font-bold">
                  Tournaments
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {status === "manual" && (
        <div className="glass-card border border-yellow-500/30 bg-yellow-500/5 rounded-xl p-8 shadow-2xl relative">
          <div className="absolute top-3 right-3 text-[10px] bg-yellow-500/20 text-yellow-400 font-bold px-2 py-0.5 rounded-full border border-yellow-500/20 flex items-center gap-1">
            <Clock className="h-3 w-3 animate-[pulse_1s_infinite]" /> Manual Review
          </div>

          <div className="text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center mx-auto">
              <ShieldAlert className="h-8 w-8 text-yellow-500" />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-black text-yellow-400 tracking-wider">Manual Review Queued</h2>
              <p className="text-xs text-zinc-400 font-sans">
                {failReason || "We couldn't instantly auto-verify your payment, so our team will verify it manually."}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-900 bg-zinc-950/80 p-4 text-left space-y-2">
              <p className="text-xs font-bold text-zinc-300 font-sans">What happens next?</p>
              <ul className="text-[11px] text-zinc-500 font-sans list-disc list-inside space-y-1">
                <li>Your submission has been safely recorded as <span className="text-yellow-500 font-bold">Pending</span>.</li>
                <li>Organizers will cross-reference your screenshot within 1 hour.</li>
                <li>Your room slot and finalized ID will be emailed and updated in your profile.</li>
              </ul>
            </div>

            {extracted?.transactionId && (
              <div className="text-xs text-zinc-500 font-mono">
                Extracted Transaction ID: <span className="text-zinc-400 select-all font-bold">{extracted.transactionId}</span>
              </div>
            )}

            {cleanWhatsAppLink && (
              <div className="rounded-xl border border-zinc-900 bg-zinc-950/40 p-4 text-center">
                <p className="text-[10px] text-zinc-400 mb-3 font-sans">
                  You can join the WhatsApp group now, but your slot will only be confirmed once approved.
                </p>
                <a href={cleanWhatsAppLink} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full text-[#25D366] border-[#25D366]/30 hover:bg-[#25D366]/10 text-xs font-bold uppercase tracking-wider">
                    Join WhatsApp Group
                  </Button>
                </a>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center pt-2">
              <Link href={orgSlug ? `/o/${orgSlug}` : "/profile"} className="flex-1">
                <Button className="w-full bg-brand hover:bg-brand-hover text-white text-xs uppercase tracking-wider font-bold">
                  {orgSlug ? "Org Home" : "View Profile"}
                </Button>
              </Link>
              <Link href={orgSlug ? `/o/${orgSlug}/tournaments` : "/"} className="flex-1">
                <Button variant="secondary" className="w-full text-xs uppercase tracking-wider font-bold">
                  {orgSlug ? "Tournaments" : "Go Home"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
