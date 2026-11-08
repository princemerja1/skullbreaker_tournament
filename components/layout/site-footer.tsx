import Link from "next/link";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { branding } from "@/config/branding";

export function SiteFooter() {
  const contactsEnv =
    process.env.NEXT_PUBLIC_ORGANIZER_CONTACTS || `Support:${branding.organization.supportPhone || "+919876543210"}`;
  const contacts = contactsEnv
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  return (
    <footer className="mt-auto border-t border-red-950/40 bg-black py-12">
      <div className="mx-auto max-w-6xl px-4 flex flex-col gap-8">
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">{branding.shortName}</h4>
            <p className="text-xs leading-relaxed">
              {branding.description}
            </p>
            <div className="flex flex-col gap-3 mt-2">
              {branding.urls.instagramUrl && (
                <a 
                  href={branding.urls.instagramUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-[#E1306C] transition-colors flex items-center gap-2"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                  <span className="text-sm font-medium">Follow us on Instagram</span>
                </a>
              )}
              {branding.urls.youtubeUrl && (
                <a 
                  href={branding.urls.youtubeUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-[#FF0000] transition-colors flex items-center gap-2"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/></svg>
                  <span className="text-sm font-medium">Subscribe on YouTube</span>
                </a>
              )}
              {branding.urls.discordUrl && (
                <a 
                  href={branding.urls.discordUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-[#5865F2] transition-colors flex items-center gap-2"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.094 13.094 0 0 1-1.873-.894.077.077 0 0 1-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 0 1 .077-.011c3.92 1.793 8.18 1.793 12.061 0a.073.073 0 0 1 .078.009c.12.099.246.195.373.289a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.156 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.156-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.156 2.418z"/>
                  </svg>
                  <span className="text-sm font-medium">Join our Discord</span>
                </a>
              )}
            </div>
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
            <InstallAppButton />
          </div>

          <div className="flex flex-col gap-3 text-zinc-400">
            <h4 className="text-white font-orbitron font-bold uppercase tracking-wider mb-2">Support</h4>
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
          </div>
        </div>

        <div className="border-t border-zinc-900 pt-8 text-center flex flex-col gap-3">
          <div className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-mono">
            <span className="text-zinc-400 font-bold">DISCLAIMER:</span> These events are independent community tournaments organized by {branding.organization.name}. 
            They are NOT sponsored, endorsed, administered by, or associated with KRAFTON, Riot Games, Garena, Level Infinite, or any other game developer/publisher.
          </div>
          <div className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
            © {new Date().getFullYear()} {branding.organization.name}. All Rights Reserved.
          </div>
        </div>

      </div>
    </footer>
  );
}
