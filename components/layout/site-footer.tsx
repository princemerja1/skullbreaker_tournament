"use client";

import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname?.includes("/overlay")) return null;
  const contactsEnv =
    process.env.NEXT_PUBLIC_ORGANIZER_CONTACTS || "WhatsApp:+919876543210";
  const contacts = contactsEnv
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  return (
    <footer className="mt-auto border-t border-red-950/40 bg-black py-8">
      <div className="mx-auto max-w-6xl px-4 text-center text-sm text-zinc-500">
        <p>BGMI Squad Tournament — Organized by Skullbreaker Esports</p>
        <p className="mt-1">
          Contacts:{" "}
          {contacts.map((c, i) => (
            <span key={i}>
              {c}
              {i < contacts.length - 1 ? " | " : ""}
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}
