"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import type { OrgBranding } from "@/types/org";

interface OrgLayoutWrapperProps {
  children: React.ReactNode;
  orgSlug: string;
  branding: OrgBranding;
}

import { useState } from "react";
import { Menu, X } from "lucide-react";

function OrgLayoutInner({ children, orgSlug, branding }: OrgLayoutWrapperProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Hide org header, footer, and floating badge for OBS overlays and admin routes
  const isOverlayOrAdmin = pathname?.includes("/overlay/") || pathname?.includes("/admin");

  if (isOverlayOrAdmin) {
    return <>{children}</>;
  }

  // If user came from main SkullBreaker tournaments feed (?from=main), render SkullBreaker navbar & footer
  const isFromMain = searchParams.get("from") === "main" || searchParams.get("from") === "skullbreaker";

  if (isFromMain) {
    return (
      <div className="min-h-screen bg-[#050505] text-zinc-100 font-sans flex flex-col selection:bg-brand/30 relative">
        <SiteHeader />
        <main className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </div>
    );
  }

  const primaryColor = branding.primaryColor;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 font-sans flex flex-col selection:bg-brand/30 relative">
      {/* Minimal Header — Org Branded Only */}
      <header className="border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href={`/o/${orgSlug}`} className="flex items-center gap-3 group">
            <div 
              className="h-9 w-9 flex items-center justify-center font-bold text-sm transition-transform group-hover:scale-105"
            >
              {branding.logoUrl ? (
                <img src={branding.logoUrl} alt={branding.orgName} className="h-full w-full object-contain" />
              ) : (
                <span style={{ color: primaryColor }}>{branding.orgName.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            <span className="font-bold text-white text-base uppercase tracking-wider group-hover:text-zinc-200 transition-colors truncate max-w-[200px] sm:max-w-none">
              {branding.orgName}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold uppercase tracking-wider font-mono text-zinc-400">
            <Link href={`/o/${orgSlug}`} className="hover:text-white transition-colors">Home</Link>
            <Link href={`/o/${orgSlug}/tournaments`} className="hover:text-white transition-colors">Tournaments</Link>
            <Link href={`/o/${orgSlug}/rules`} className="hover:text-white transition-colors">Rules</Link>
            <Link 
              href={`/o/${orgSlug}/tournaments`}
              className="px-3.5 py-1.5 rounded text-white font-bold transition-all hover:opacity-90 shadow-md"
              style={{ backgroundColor: primaryColor }}
            >
              Register Now
            </Link>
          </nav>

          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-zinc-400 hover:text-white p-2"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-zinc-900 bg-zinc-950 p-4 space-y-3 font-mono text-xs font-bold uppercase tracking-wider animate-in slide-in-from-top-2">
            <Link 
              href={`/o/${orgSlug}`} 
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-zinc-300 hover:text-white"
            >
              Home
            </Link>
            <Link 
              href={`/o/${orgSlug}/tournaments`} 
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-zinc-300 hover:text-white"
            >
              Tournaments
            </Link>
            <Link 
              href={`/o/${orgSlug}/rules`} 
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-zinc-300 hover:text-white"
            >
              Rules & Regulations
            </Link>
            <Link 
              href={`/o/${orgSlug}/tournaments`}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 text-center rounded text-white font-bold"
              style={{ backgroundColor: primaryColor }}
            >
              Register Now
            </Link>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Minimal Org Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-8 px-4 text-center">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-zinc-500">
          <p>© {new Date().getFullYear()} {branding.orgName}. All rights reserved.</p>
          
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <Link href={`/o/${orgSlug}/rules`} className="hover:text-white transition-colors">Rules</Link>
            <span>•</span>
            <Link href={`/o/${orgSlug}/fair-play`} className="hover:text-white transition-colors">Fair Play</Link>
            <span>•</span>
            <Link href={`/o/${orgSlug}/terms`} className="hover:text-white transition-colors">Terms</Link>
            <span>•</span>
            <Link href={`/o/${orgSlug}/privacy`} className="hover:text-white transition-colors">Privacy</Link>
            <span>•</span>
            <Link href={`/o/${orgSlug}/refund`} className="hover:text-white transition-colors">Refund</Link>
          </div>

          <div className="flex items-center gap-2">
            <span>Powered by</span>
            <a href="https://skullbreaker.in" target="_blank" rel="noreferrer" className="font-bold text-white hover:text-brand transition-colors">
              SkullBreaker Esports
            </a>
          </div>
        </div>
      </footer>

      {/* SkullBreaker Floating Logo (Bottom Right Corner) */}
      <a 
        href="https://skullbreaker.in" 
        target="_blank" 
        rel="noreferrer"
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/90 border border-zinc-800 text-zinc-400 hover:text-white hover:border-brand transition-all shadow-2xl backdrop-blur-md text-xs font-mono group"
        title="Powered by SkullBreaker Esports"
      >
        <img 
          src="/SkullBreaker.webp" 
          alt="SkullBreaker" 
          className="h-5 w-5 object-contain rounded-full group-hover:scale-110 transition-transform" 
        />
        <span className="font-bold text-zinc-300 group-hover:text-brand">SkullBreaker</span>
      </a>
    </div>
  );
}

export function OrgLayoutWrapper(props: OrgLayoutWrapperProps) {
  return (
    <Suspense fallback={<>{props.children}</>}>
      <OrgLayoutInner {...props} />
    </Suspense>
  );
}
