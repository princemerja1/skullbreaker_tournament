"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export function SetPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();
  const supabase = createBrowserClient();

  useEffect(() => {
    // Listen to Supabase Auth State changes to capture recovery tokens from hash fragment
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setCheckingSession(false);
      }
    });

    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setCheckingSession(false);
      } else {
        // Give 2 seconds for hash fragment token parsing before showing session warning
        setTimeout(() => setCheckingSession(false), 2000);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);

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

    const { error: updateError } = await supabase.auth.updateUser({ password: pass });

    if (updateError) {
      console.error("Failed to update password:", updateError);
      setError(updateError.message || "Failed to update password. Please try again.");
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);

    // Redirect to login or org admin portal
    setTimeout(() => {
      router.push("/login?message=Password_Updated_Successfully");
    }, 1500);
  }

  if (checkingSession) {
    return (
      <div className="py-8 text-center space-y-3">
        <Loader2 className="h-8 w-8 text-brand animate-spin mx-auto" />
        <p className="text-xs text-zinc-400 font-mono">Verifying authentication token...</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center space-y-3">
        <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
        <h3 className="text-lg font-bold text-white uppercase tracking-wider">Password Set Successfully!</h3>
        <p className="text-xs text-zinc-400">Redirecting to login portal...</p>
      </div>
    );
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
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        {loading ? "Updating Password..." : "Set Password & Access Portal"}
      </Button>
    </form>
  );
}
