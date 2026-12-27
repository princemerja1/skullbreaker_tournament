"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updatePlatformWhatsApp } from "@/app/admin/live-stream-action";
import { MessageSquare, CheckCircle2, ExternalLink, ShieldAlert, Loader2 } from "lucide-react";

export function PlatformWhatsAppSettings({ initialPhone }: { initialPhone: string }) {
  const [phone, setPhone] = useState(initialPhone || "919724768500");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setErrorMsg("");

    try {
      const clean = phone.replace(/[^0-9]/g, "").trim();
      if (!clean) {
        throw new Error("WhatsApp number cannot be empty");
      }
      await updatePlatformWhatsApp(clean);
      setMessage("Platform WhatsApp support number updated successfully!");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update WhatsApp number");
    } finally {
      setSaving(false);
    }
  }

  const cleanDigits = phone.replace(/[^0-9]/g, "");
  const previewUrl = `https://wa.me/${cleanDigits}?text=Hi%20CHARUSAT%20SPOURAL%20Support`;

  return (
    <div className="glass-card p-6 border border-zinc-800 bg-zinc-950/60 rounded-xl shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wider text-white font-orbitron">
              WhatsApp Support Integration
            </h2>
            <p className="text-xs text-zinc-400 font-sans mt-0.5">
              Configure the default WhatsApp support number displayed across Org Hub and pricing cards.
            </p>
          </div>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-950/40 border border-red-800/60 rounded-lg text-red-400 text-xs flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2 font-mono">
            Support WhatsApp Phone (with Country Code)
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="919724768500"
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-white font-mono placeholder-zinc-500 focus:outline-none focus:border-brand"
            />
            <Button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs px-6 h-10 rounded-lg shrink-0 gap-1.5"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...
                </>
              ) : (
                "Save WhatsApp"
              )}
            </Button>
          </div>
          <p className="text-[11px] text-zinc-500 mt-1.5 font-sans">
            Format: Country code without '+' symbol, followed by 10-digit mobile (e.g., 919724768500).
          </p>
        </div>

        {cleanDigits && (
          <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-400 truncate">
              Live link: <code className="text-emerald-400 font-mono">{previewUrl}</code>
            </span>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-400 hover:text-white inline-flex items-center gap-1 shrink-0 font-medium"
            >
              Test Link <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </form>
    </div>
  );
}
