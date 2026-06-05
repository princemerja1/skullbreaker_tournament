"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";

const links = [
  { href: "/", label: "Home" },
  { href: "/teams", label: "Teams" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/rules", label: "Rules" },
  { href: "/profile", label: "Profile" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  if (pathname?.includes("/overlay")) return null;

  return (
    <header className="sticky top-0 z-50 pointer-events-auto border-b border-red-950/50 bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <SkullbreakerLogo
          showWordmark
          imageClassName="h-10 w-auto sm:h-12"
          priority
        />

        <nav
          role="tablist"
          aria-label="Primary navigation"
          className="flex items-center gap-1 overflow-x-auto whitespace-nowrap scrollbar-none max-w-none py-1"
        >
          {links.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-zinc-900 text-brand"
                    : "text-zinc-300 hover:bg-zinc-900 hover:text-brand"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
