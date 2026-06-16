"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";

const links = [
  { href: "/rosters", label: "Rosters" },
  { href: "/creators", label: "Creators" },
  { href: "/sponsors", label: "Sponsors" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/news", label: "News" },
  { href: "/media", label: "Media" },
  { href: "/profile", label: "Profile" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (pathname?.includes("/overlay")) return null;

  return (
    <header className="sticky top-0 z-50 pointer-events-auto border-b border-zinc-900 bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 relative">
        <SkullbreakerLogo
          showWordmark
          imageClassName="h-10 w-auto sm:h-12"
          priority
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

        {/* Mobile Menu Toggle */}
        <button 
          className="md:hidden p-2 text-zinc-400 hover:text-white transition-colors no-zoom"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Toggle mobile menu"
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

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
