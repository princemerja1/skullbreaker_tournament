import Link from "next/link";
import { AppLogo } from "@/components/brand/app-logo";
import { branding } from "@/config/branding";

export function SiteFooter() {
  const contactsEnv =
    process.env.NEXT_PUBLIC_ORGANIZER_CONTACTS || `Support:${branding.organization.supportPhone || "+919876543210"}`;
  const contacts = contactsEnv
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  return (
    <footer className="mt-auto border-t border-brand/20 bg-black py-12">
      <div className="mx-auto max-w-6xl px-4 flex flex-col gap-8">
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="flex flex-col gap-3 text-zinc-400 min-w-0">
            <AppLogo showDualLogo={false} imageClassName="h-8 w-auto max-w-[210px] object-contain" className="mb-1" />
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider">{branding.appName}</h4>
            <p className="text-xs leading-relaxed">
              {branding.description}
            </p>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Policies</h4>
            <Link href="/terms" prefetch={false} className="hover:text-brand transition-colors">Terms & Conditions</Link>
            <Link href="/privacy" prefetch={false} className="hover:text-brand transition-colors">Privacy Policy</Link>
            <Link href="/refund" prefetch={false} className="hover:text-brand transition-colors">Refund & Cancellation</Link>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Tournament</h4>
            <Link href="/rules" prefetch={false} className="hover:text-brand transition-colors">Official Rulebook</Link>
            <Link href="/fairplay" prefetch={false} className="hover:text-brand transition-colors">Fair Play & Anti-Cheat</Link>
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Support & System</h4>
            <Link href="/contact" prefetch={false} className="hover:text-brand transition-colors">Contact Support</Link>
            <p className="text-xs">
              Contacts:{" "}
              {contacts.map((c, i) => (
                <span key={i}>
                  {c}
                  {i < contacts.length - 1 ? " | " : ""}
                </span>
              ))}
            </p>
            <div className="pt-2 border-t border-zinc-900 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Want this Tournament System or Live Broadcasting?
              </p>
              <p className="text-xs text-zinc-400">
                WhatsApp Support:{" "}
                <a href="https://wa.me/919724768500" target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">
                  +91 9724768500
                </a>
              </p>
              <p className="text-xs text-zinc-400">
                Email:{" "}
                <a href="mailto:merjaprince1020@gmail.com" className="text-brand hover:underline">
                  merjaprince1020@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-900 pt-8 text-center flex flex-col gap-3">
          <div className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-mono">
            <span className="text-zinc-400 font-bold">DISCLAIMER:</span> These events are independent community tournaments organized by {branding.organization.name}. 
            They are NOT sponsored, endorsed, administered by, or associated with KRAFTON or BGMI.
          </div>
          <div className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
            © {new Date().getFullYear()} {branding.organization.name}. All Rights Reserved.
          </div>
        </div>

      </div>
    </footer>
  );
}
