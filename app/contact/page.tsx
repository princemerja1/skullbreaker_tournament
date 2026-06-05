import { Mail, Phone } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Skullbreaker",
  description: "Get in touch with the Skullbreaker tournament organizers.",
};

export default function ContactPage() {
  const contacts = [
    { name: "Prince Merja", phone: "+91 9724768500", role: "Tournament Organizer" },
    { name: "James Vidja", phone: "+91 8511923798", role: "Operations Lead" },
    { name: "Radhe Kalariya", phone: "+91 7046492578", role: "Support Coordinator" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="text-center mb-12">
        <h1 className="font-teko text-5xl uppercase tracking-widest text-white sm:text-6xl animate-logo-glow">
          Contact <span className="text-brand">Us</span>
        </h1>
        <p className="mt-4 text-zinc-400 font-mono text-sm max-w-xl mx-auto">
          Need help with registration, match scheduling, or general inquiries? 
          Reach out to our management team directly.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {contacts.map((contact, index) => (
          <div
            key={contact.name}
            className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 bgmi-metallic-card transition-all hover:border-brand/40 hover:shadow-[0_0_20px_rgba(220,38,38,0.15)] group"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand mb-4 group-hover:scale-110 transition-transform">
              <Phone className="h-5 w-5" />
            </div>
            <h3 className="font-orbitron font-bold text-xl text-zinc-100 uppercase tracking-wider">
              {contact.name}
            </h3>
            <p className="text-zinc-500 font-mono text-xs mt-1 uppercase tracking-widest">
              {contact.role}
            </p>
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <a
                href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                className="flex items-center gap-2 text-zinc-300 hover:text-brand font-mono font-semibold transition-colors"
              >
                {contact.phone}
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Support Message Box */}
      <div className="mt-12 rounded-2xl border border-red-950 bg-gradient-to-br from-red-950/20 to-black p-8 text-center max-w-2xl mx-auto">
        <Mail className="h-8 w-8 text-brand mx-auto mb-4 opacity-80" />
        <h2 className="font-orbitron font-bold text-lg text-zinc-200 mb-2">General Inquiries</h2>
        <p className="text-zinc-400 text-sm">
          For business collaborations, sponsorships, or partnership opportunities, 
          please contact us via WhatsApp on any of the numbers provided above.
        </p>
      </div>
    </div>
  );
}
