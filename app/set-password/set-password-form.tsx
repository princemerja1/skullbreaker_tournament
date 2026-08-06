"use client";

import { useState } from "react";
import { setNewPassword } from "@/app/actions/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, CheckCircle2, AlertCircle } from "lucide-react";

export function SetPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const pass = formData.get("password") as string;
    const confirm = formData.get("confirm_password") as string;

    if (pass !== confirm) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      await setNewPassword(formData);
    } catch (err: any) {
      setError(err.message || "Failed to update password. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400">
          New Password *
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
          <Input 
            type="password" 
            name="password" 
            placeholder="At least 6 characters" 
            required 
            minLength={6}
            className="pl-10 bg-zinc-950 border-zinc-800 text-white"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400">
          Confirm New Password *
        </label>
        <div className="relative">
          <Lock className="absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
          <Input 
            type="password" 
            name="confirm_password" 
            placeholder="Re-enter new password" 
            required 
            minLength={6}
            className="pl-10 bg-zinc-950 border-zinc-800 text-white"
          />
        </div>
      </div>

      <Button 
        type="submit" 
        disabled={loading}
        className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-12 gap-2"
      >
        <CheckCircle2 className="h-4 w-4" />
        {loading ? "Updating Password..." : "Set Password & Access Portal"}
      </Button>
    </form>
  );
}
