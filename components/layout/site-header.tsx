"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SkullbreakerLogo } from "@/components/brand/skullbreaker-logo";

const links = [
  { href: "/", label: "Home" },
  { href: "/teams", label: "Teams" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/rules", label: "Rules" },
  { href: "/register", label: "Register" },
];

export function SiteHeader() {
  const pathname = usePathname();
  if (pathname?.includes("/overlay")) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-red-950/50 bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <SkullbreakerLogo
          showWordmark
          imageClassName="h-10 w-auto sm:h-12"
          priority
        />
        <nav className="flex items-center gap-1 sm:gap-3 overflow-x-auto whitespace-nowrap scrollbar-none max-w-[70%] sm:max-w-none py-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-block rounded-md px-2 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-brand sm:px-3 sm:text-sm"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
