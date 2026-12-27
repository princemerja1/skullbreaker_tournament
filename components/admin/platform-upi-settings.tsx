"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { updatePlatformUpiId } from "@/app/admin/live-stream-action";
import { QrCode, CheckCircle2, ShieldAlert, Copy, Check } from "lucide-react";

export function PlatformUpiSettings({ initialUpiId }: { initialUpiId: string }) {
  const [upiId, setUpiId] = useState(initialUpiId || "princemerja@yesfam");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      if (!upiId.trim()) {
        throw new Error("UPI ID cannot be empty");
      }
      await updatePlatformUpiId(upiId.trim());
      setMessage("Platform Payment UPI ID updated successfully!");
    } catch (err: any) {
      setMessage("Error updating UPI ID: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    `upi://pay?pa=${upiId.trim() || "princemerja@yesfam"}&pn=${encodeURIComponent("CHARUSAT SPOURAL Esports")}&cu=INR`
  )}`;

  return (
    <div className="glass-card p-6 border border-zinc-800 bg-zinc-950/60 rounded-xl shadow-xl">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand/10 border border-brand/30 rounded-xl">
            <QrCode className="h-6 w-6 text-brand" />
          </div>
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wider text-white font-orbitron">
              Platform Payment UPI ID
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Global UPI QR Code & ID for main CHARUSAT SPOURAL tournament entry fees
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Live QR Code Preview */}
        <div className="flex flex-col items-center justify-center p-4 bg-zinc-900/40 rounded-xl border border-zinc-800">
          <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 mb-3">Live QR Preview</p>
          <div className="w-36 h-36 bg-white p-2 rounded-xl flex items-center justify-center shadow-lg overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src={qrCodeUrl} 
              alt="UPI QR Code Preview" 
              className="w-full h-full object-contain" 
            />
          </div>
          <p className="text-xs text-zinc-400 font-mono mt-3 text-center truncate max-w-full px-2">
            {upiId || "princemerja@yesfam"}
          </p>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="md:col-span-2 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
              Payment UPI ID (VPA)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. princemerja@yesfam or 9876543210@paytm"
                required
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={copyToClipboard}
                title="Copy UPI ID"
                className="px-3 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
              >
                {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 mt-2">
              Teams registering for platform tournaments will see QR codes generated for this UPI ID. Payments are scanned and verified automatically.
            </p>
          </div>

          <div className="pt-2 flex items-center gap-4">
            <Button
              type="submit"
              disabled={saving}
              className="bg-brand hover:bg-brand-hover text-white uppercase tracking-wider font-bold text-xs px-5 py-2.5"
            >
              {saving ? "Saving UPI ID..." : "Save UPI ID"}
            </Button>
          </div>

          {message && (
            <div className={`mt-3 p-3 rounded-lg flex items-center gap-2 text-xs font-medium border ${
              message.includes('Error') ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-green-500/10 border-green-500/30 text-green-400'
            }`}>
              {message.includes('Error') ? <ShieldAlert className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{message}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
