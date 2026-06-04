"use client";

import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.includes("/overlay")) return null;

  return (
    <footer className="mt-auto border-t border-red-950/40 bg-black py-8">
      <div className="mx-auto max-w-6xl px-4 text-center text-sm text-zinc-500">
        <p>BGMI Squad Tournament — Organized by Skullbreaker Esports</p>
        <p className="mt-1">Questions? Contact organizers on WhatsApp.</p>
      </div>
    </footer>
  );
}
