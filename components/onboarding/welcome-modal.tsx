"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trophy, Shield, Users, ArrowRight, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { branding } from "@/config/branding";

const STORAGE_KEY = "tourney_onboarding_dismissed:v1";

export function WelcomeOnboardingModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Check if user has already dismissed onboarding
    try {
      const dismissed = localStorage.getItem(STORAGE_KEY);
      if (!dismissed) {
        setIsOpen(true);
      }
    } catch {
      // In private mode or restricted localStorage, default to closed
    }
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {}
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 shadow-2xl text-left">
        {/* Close Button */}
        <button
          onClick={handleDismiss}
          aria-label="Close welcome guide"
          className="absolute top-4 right-4 rounded-lg p-2 text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 border border-brand/20 text-brand">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 id="onboarding-title" className="font-heading text-xl sm:text-2xl font-bold uppercase tracking-wide text-white">
              Welcome to {branding.shortName}
            </h2>
            <p className="text-xs text-zinc-400">Competitive Tournament & Operations Platform</p>
          </div>
        </div>

        <p className="text-sm text-zinc-300 font-sans leading-relaxed mb-6">
          Everything you need to compete or run professional esports championships. Choose your path below:
        </p>

        {/* Pathways */}
        <div className="space-y-3 mb-6">
          <Link
            href="/tournaments"
            onClick={handleDismiss}
            className="flex items-start gap-4 p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:bg-zinc-900 hover:border-brand/40 transition-all group"
          >
            <div className="mt-0.5 rounded-lg bg-red-500/10 p-2 text-brand">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                Join a Tournament
                <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-brand transition-colors" />
              </div>
              <p className="text-xs text-zinc-400 mt-1 font-sans">
                Browse open events, register your squad, verify room slots, and track live standings.
              </p>
            </div>
          </Link>

          <Link
            href="/org"
            onClick={handleDismiss}
            className="flex items-start gap-4 p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:bg-zinc-900 hover:border-brand/40 transition-all group"
          >
            <div className="mt-0.5 rounded-lg bg-orange-500/10 p-2 text-orange-400">
              <Users className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <div className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                Host for Your Clan or Org
                <ArrowRight className="h-4 w-4 text-zinc-500 group-hover:text-orange-400 transition-colors" />
              </div>
              <p className="text-xs text-zinc-400 mt-1 font-sans">
                Set up branded qualifiers, automated serpentine draws, and real-time OBS overlays.
              </p>
            </div>
          </Link>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-4 border-t border-zinc-900">
          <Link
            href="/rules"
            onClick={handleDismiss}
            className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1.5 transition-colors"
          >
            <Shield className="h-3.5 w-3.5" />
            Fair Play Guidelines
          </Link>
          <Button
            onClick={handleDismiss}
            variant="ghost"
            size="sm"
            className="text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            Got it, take me in
          </Button>
        </div>
      </div>
    </div>
  );
}

