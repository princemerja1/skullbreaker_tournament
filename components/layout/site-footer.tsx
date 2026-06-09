"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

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
    <footer className="mt-auto border-t border-red-950/40 bg-black py-12">
      <div className="mx-auto max-w-6xl px-4 flex flex-col gap-8">
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Skullbreaker</h4>
            <p className="text-xs leading-relaxed">
              Premium competitive BGMI experiences. A community-driven independent organizer dedicated to fair play and true skill testing.
            </p>
            <div className="flex flex-col gap-3 mt-2">
              <a 
                href="https://www.instagram.com/skullbreakerrv?igsh=Nzk2ZzFueXd3MHF0&utm_source=qr" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-[#E1306C] transition-colors flex items-center gap-2"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                <span className="text-sm font-medium">Follow us on Instagram</span>
              </a>
              <a 
                href="https://youtube.com/@5kullbreaker?si=MD622KmajNgtG-Mb" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-[#FF0000] transition-colors flex items-center gap-2"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                <span className="text-sm font-medium">Subscribe on YouTube</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Policies</h4>
            <Link href="/terms" className="hover:text-brand transition-colors">Terms & Conditions</Link>
            <Link href="/privacy" className="hover:text-brand transition-colors">Privacy Policy</Link>
            <Link href="/refund" className="hover:text-brand transition-colors">Refund & Cancellation</Link>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Tournament</h4>
            <Link href="/rules" className="hover:text-brand transition-colors">Official Rulebook</Link>
            <Link href="/fairplay" className="hover:text-brand transition-colors">Fair Play & Anti-Cheat</Link>
            <Link href="/leaderboard" className="hover:text-brand transition-colors">Leaderboard Archive</Link>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Support</h4>
            <Link href="/contact" className="hover:text-brand transition-colors">Contact Support</Link>
            <p className="text-xs">
              Contacts:{" "}
              {contacts.map((c, i) => (
                <span key={i}>
                  {c}
                  {i < contacts.length - 1 ? " | " : ""}
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className="border-t border-zinc-900 pt-8 text-center flex flex-col gap-3">
          <div className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-mono">
            <span className="text-zinc-400 font-bold">DISCLAIMER:</span> This event is an independent community tournament organized by Skullbreaker Esports. 
            It is NOT sponsored, endorsed, administered by, or associated with KRAFTON, Level Infinite, or BGMI.
          </div>
          <div className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
            © {new Date().getFullYear()} Skullbreaker Esports. All Rights Reserved.
          </div>
        </div>

      </div>
    </footer>
  );
}
