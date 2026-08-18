"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";
import { NotificationCenter } from "@/components/layout/notification-center";
import { UserNav } from "@/components/layout/user-nav";

const links = [
  { href: "/rosters", label: "Rosters" },
  { href: "/creators", label: "Creators" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (pathname?.includes("/overlay")) return null;

  return (
    <header className="sticky top-0 z-50 pointer-events-auto border-b border-zinc-900 bg-black/95 md:bg-black/80 md:backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 relative">
        <SkullbreakerLogo
          showWordmark
          imageClassName="h-10 w-auto sm:h-12"
        />

        {/* Desktop Navigation */}
        <nav
          role="tablist"
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 py-1"
        >
          {links.map((link) => {
            const isActive = pathname === link.href || (pathname?.startsWith(link.href) && link.href !== '/');
            return (
              <Link
                key={link.href}
                href={link.href}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? "page" : undefined}
                className={`relative px-2 py-1.5 text-sm font-bold uppercase tracking-[0.15em] transition-colors ${
                  isActive
                    ? "text-brand"
                    : "text-zinc-400 hover:text-white"
                } group`}
              >
                {link.label}
                {/* Underline Indicator */}
                <span className={`absolute -bottom-1 left-0 h-0.5 bg-brand transition-all duration-300 ease-out ${
                  isActive ? "w-full" : "w-0 group-hover:w-full"
                }`} />
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-4">
          <NotificationCenter />
          <UserNav />
        </div>

        {/* Mobile Actions & Menu Toggle */}
        <div className="flex md:hidden items-center gap-3">
          <NotificationCenter />
          <UserNav />
          <button 
            className="p-2 text-zinc-400 hover:text-white transition-colors no-zoom"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? (
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" x2="6" y1="6" y2="18" />
                <line x1="6" x2="18" y1="6" y2="18" />
              </svg>
            ) : (
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <nav className="md:hidden absolute top-full left-0 right-0 bg-black/95 border-b border-zinc-900 p-4 flex flex-col gap-4 shadow-2xl animate-fade-in-up origin-top">
            {links.map((link) => {
              const isActive = pathname === link.href || (pathname?.startsWith(link.href) && link.href !== '/');
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`text-sm font-bold uppercase tracking-widest p-3 rounded-lg transition-colors ${
                    isActive ? "bg-brand/10 text-brand border border-brand/20" : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
