"use client";

import { useState, useEffect } from "react";
import { Download, X, Smartphone, Sparkles, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // 1. Check if already installed / running in standalone PWA mode
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    if (isRunningStandalone) {
      setIsStandalone(true);
      return;
    }

    // 2. Check dismissal cooldown in localStorage
    const dismissedUntil = localStorage.getItem("skb_pwa_dismissed_until");
    const isCooldownActive = dismissedUntil && Date.now() < parseInt(dismissedUntil, 10);

    // 3. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent);

    if (isAppleDevice && isSafari && !isRunningStandalone) {
      setIsIOS(true);
      if (!isCooldownActive) {
        const timer = setTimeout(() => setShowPrompt(true), 3000);
        return () => clearTimeout(timer);
      }
    }

    // 4. Listen for Chrome / Android / Edge install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!isCooldownActive) {
        setTimeout(() => setShowPrompt(true), 2500);
      }
    };

    // 5. Allow manual re-triggering from anywhere via custom event (e.g. Footer, Profile, Navbar)
    const handleManualTrigger = () => {
      localStorage.removeItem("skb_pwa_dismissed_until");
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("open-pwa-install", handleManualTrigger);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("open-pwa-install", handleManualTrigger);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      if (isIOS) {
        alert("To install on iOS:\n1. Tap the Share button in Safari toolbar\n2. Scroll down & select 'Add to Home Screen'");
        return;
      }
      // If browser doesn't support programmatic prompt, notify user
      alert("To install SkullBreaker:\nTap your browser's menu (3 dots) and select 'Install app' or 'Add to Home screen'.");
      return;
    }

    await deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;

    if (choiceResult.outcome === "accepted") {
      setShowPrompt(false);
      setDeferredPrompt(null);
    } else {
      dismissForDays(7);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    dismissForDays(7);
  };

  const dismissForDays = (days: number) => {
    const until = Date.now() + days * 24 * 60 * 60 * 1000;
    localStorage.setItem("skb_pwa_dismissed_until", until.toString());
  };

  if (!showPrompt || isStandalone) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 animate-in slide-in-from-bottom-5 duration-300 font-sans">
      <div className="p-4 sm:p-4.5 rounded-2xl bg-zinc-950/95 border border-brand/40 backdrop-blur-xl shadow-2xl shadow-brand/10 flex items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-brand via-orange-500 to-amber-500 p-0.5 shrink-0 shadow-md shadow-brand/20 overflow-hidden flex items-center justify-center">
            <img
              src="/SB.webp?v=2"
              alt="SkullBreaker App Icon"
              className="h-full w-full object-cover rounded-[10px]"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h4 className="font-bold text-xs sm:text-sm text-white truncate">
                Install SkullBreaker App
              </h4>
              <span className="bg-brand/10 border border-brand/30 text-brand text-[9px] font-mono font-bold px-1.5 py-0.2 rounded shrink-0">
                PWA
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              {isIOS
                ? "Tap Share & select 'Add to Home Screen'"
                : "Instant match alerts & offline points tables"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isIOS ? (
            <button
              onClick={handleInstallClick}
              className="flex items-center gap-1 text-[11px] font-semibold text-brand bg-brand/10 hover:bg-brand/20 border border-brand/30 px-2.5 py-1.5 rounded-xl transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share → Add</span>
            </button>
          ) : (
            <Button
              size="sm"
              onClick={handleInstallClick}
              className="h-8.5 px-3 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-xl gap-1.5 shadow-md shadow-brand/20"
            >
              <Download className="h-3.5 w-3.5" /> Install
            </Button>
          )}

          <button
            onClick={handleDismiss}
            className="p-1 text-zinc-500 hover:text-white rounded-lg transition-colors ml-0.5"
            aria-label="Dismiss install prompt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
