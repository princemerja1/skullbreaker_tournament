"use client";

import { useState } from "react";
import { submitContactMessage } from "@/app/actions/contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Send } from "lucide-react";

export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    const result = await submitContactMessage(formData);

    if (result.error) {
      setError(result.error);
    } else if (result.success) {
      setSuccess(true);
      (e.target as HTMLFormElement).reset();
    }
    
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-zinc-950/60 border border-zinc-800 p-6 sm:p-8 rounded-xl shadow-2xl backdrop-blur-sm relative overflow-hidden">
      {/* Decorative red glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-brand/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
      
      <div className="grid sm:grid-cols-2 gap-6 relative z-10">
        <div className="space-y-2">
          <label htmlFor="name" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Name</label>
          <Input 
            id="name" 
            name="name" 
            required 
            placeholder="Your name"
            className="bg-black/50 border-zinc-800 focus-visible:ring-brand focus-visible:border-brand text-white transition-all h-12"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Email Address</label>
          <Input 
            id="email" 
            name="email" 
            type="email" 
            required 
            placeholder="your@email.com"
            className="bg-black/50 border-zinc-800 focus-visible:ring-brand focus-visible:border-brand text-white transition-all h-12"
          />
        </div>
      </div>
      
      <div className="space-y-2 relative z-10">
        <label htmlFor="subject" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Subject</label>
        <Input 
          id="subject" 
          name="subject" 
          required 
          placeholder="What is this regarding?"
          className="bg-black/50 border-zinc-800 focus-visible:ring-brand focus-visible:border-brand text-white transition-all h-12"
        />
      </div>

      <div className="space-y-2 relative z-10">
        <label htmlFor="message" className="text-xs font-bold uppercase tracking-widest text-zinc-400">Message</label>
        <Textarea 
          id="message" 
          name="message" 
          required 
          placeholder="Provide details about your query..."
          className="bg-black/50 border-zinc-800 focus-visible:ring-brand focus-visible:border-brand text-white transition-all min-h-[120px] resize-y"
        />
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/50 text-red-200 text-sm rounded-lg relative z-10 animate-in fade-in zoom-in-95">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-950/40 border border-green-500/50 text-green-200 text-sm rounded-lg relative z-10 animate-in fade-in zoom-in-95">
          Your message has been sent successfully. We will get back to you shortly.
        </div>
      )}

      <Button 
        type="submit" 
        disabled={loading}
        className="w-full bg-brand hover:bg-brand-hover text-white font-bold tracking-widest uppercase h-14 relative z-10 overflow-hidden group"
      >
        <span className="relative z-10 flex items-center justify-center gap-2">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              Send Message <Send className="h-4 w-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </>
          )}
        </span>
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
      </Button>
    </form>
  );
}
