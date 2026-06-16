"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  if (pathname?.includes("/overlay")) return null;

  return (
    <header className="sticky top-0 z-50 pointer-events-auto border-b border-zinc-900 bg-black/80 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        <SkullbreakerLogo
          showWordmark
          imageClassName="h-10 w-auto sm:h-12"
          priority
        />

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

        {/* Mobile menu could be implemented here; for now showing scrollable row on mobile */}
        <nav className="md:hidden flex items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-none py-2 absolute left-0 right-0 top-full bg-black/95 border-b border-zinc-900 px-4">
           {links.map((link) => {
            const isActive = pathname === link.href || (pathname?.startsWith(link.href) && link.href !== '/');
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs font-bold uppercase tracking-widest ${
                  isActive ? "text-brand" : "text-zinc-400"
                }`}
              >
                {link.label}
              </Link>
            )
           })}
        </nav>
      </div>
    </header>
  );
}
