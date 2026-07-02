import { Card, CardContent } from "@/components/ui/card";
import { Mail, MessageCircle, Phone, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";
import { ContactForm } from "./contact-form";

export const metadata = {
  title: "Contact Support | Skullbreaker Esports",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="hero-gradient grid-pattern relative min-h-screen pt-16 sm:pt-24 pb-16">
      <div className="mx-auto max-w-4xl px-4 relative z-10">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand-hover tracking-wider uppercase mb-6">
            <MessageCircle className="h-4 w-4 text-brand" />
            24/7 Player Support
          </div>
          <h1 className="text-5xl sm:text-7xl font-teko uppercase tracking-widest text-white mb-4 drop-shadow-lg">
            Contact <span className="text-brand">Support</span>
          </h1>
          <p className="text-zinc-400 font-sans text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Need help with registration, payments, or have a dispute regarding a match? Our admin team is ready to assist you. Choose the appropriate channel below.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 mb-8">
          {/* WhatsApp Card */}
          <Card className="bgmi-metallic-card group relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(220,38,38,0.3)]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <MessageCircle className="h-32 w-32" />
            </div>
            <CardContent className="p-8 relative z-10 flex flex-col h-full">
              <div className="h-12 w-12 rounded-full bg-brand/20 border border-brand/40 flex items-center justify-center mb-6">
                <MessageCircle className="h-6 w-6 text-brand" />
              </div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-white mb-2">WhatsApp Support</h3>
              <p className="text-zinc-400 text-sm mb-6 flex-1 leading-relaxed">
                Primary contact for fast response. Use this for quick queries, registration issues, and immediate match disputes.
              </p>
              <div className="flex flex-col gap-3">
                {(process.env.NEXT_PUBLIC_ORGANIZER_CONTACTS || "WhatsApp:+91 98765 43210")
                  .split(",")
                  .map((c) => c.trim())
                  .filter(Boolean)
                  .map((contactString, idx) => {
                    const numberOnly = contactString.replace(/\D/g, "");
                    const displayLabel = contactString.includes(":") 
                      ? contactString.split(":")[0] 
                      : `Support ${idx + 1}`;
                    const displayNum = contactString.includes(":") 
                      ? contactString.split(":")[1] 
                      : contactString;

                    return (
                      <div key={idx} className="bg-black/50 border border-zinc-800 rounded-xl p-4 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[10px] sm:text-xs text-zinc-500 uppercase tracking-widest font-mono mb-1 truncate">
                            {displayLabel}
                          </p>
                          <p className="text-white font-mono font-bold tracking-wide text-sm sm:text-base break-all">
                            {displayNum}
                          </p>
                        </div>
                        {numberOnly.length >= 10 && (
                          <Link href={`https://wa.me/${numberOnly}`} target="_blank" className="flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-brand hover:bg-brand-hover flex items-center justify-center transition-colors shadow-lg shadow-brand/20">
                              <ArrowRight className="h-5 w-5 text-white" />
                            </div>
                          </Link>
                        )}
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>

          {/* Email Card */}
          <Card className="bgmi-metallic-card group relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_40px_-10px_rgba(59,130,246,0.3)] border-zinc-800">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Mail className="h-32 w-32 text-blue-500" />
            </div>
            <CardContent className="p-8 relative z-10 flex flex-col h-full">
              <div className="h-12 w-12 rounded-full bg-blue-500/20 border border-blue-500/40 flex items-center justify-center mb-6">
                <Mail className="h-6 w-6 text-blue-500" />
              </div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-white mb-2">Email / Grievance</h3>
              <p className="text-zinc-400 text-sm mb-6 flex-1 leading-relaxed">
                For serious disputes, business inquiries, partnership requests, or formal data deletion requests.
              </p>
              <div className="bg-black/50 border border-zinc-800 rounded-xl p-4">
                <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono mb-1">Support Email</p>
                <p className="text-white font-mono font-bold tracking-wide truncate">
                  skullbreakerrv@gmail.com
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Operating Hours Card */}
        <Card className="bgmi-metallic-card border-yellow-500/20 mb-12">
          <CardContent className="p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-6">
            <div className="h-14 w-14 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center flex-shrink-0">
              <Clock className="h-7 w-7 text-yellow-500" />
            </div>
            <div>
              <h3 className="text-2xl font-teko uppercase tracking-wider text-white mb-2">Response Time & Hours</h3>
              <p className="text-zinc-400 text-sm leading-relaxed mb-4">
                Our support team is actively monitoring channels from <strong className="text-zinc-200">10:00 AM to 10:00 PM IST</strong>. 
                General queries will be answered within 2-4 hours. Match disputes must be raised within 30 minutes of the match ending and will be prioritized immediately.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 text-xs font-medium text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
                  Active During Tournaments
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 text-xs font-medium text-zinc-300">
                  <span className="h-2 w-2 rounded-full bg-yellow-500"></span>
                  2-4 Hour Avg Response
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contact Form Section */}
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-teko uppercase tracking-wider text-white mb-2">Send us a Message</h2>
            <p className="text-zinc-400 text-sm">Prefer email? Fill out the form below and we'll get back to you.</p>
          </div>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
