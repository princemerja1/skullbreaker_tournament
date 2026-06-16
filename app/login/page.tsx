"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    const supabase = createBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/admin");
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="max-w-md w-full glass-card p-8 rounded-2xl border-t-4 border-t-brand animate-fade-in-up">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 bg-zinc-900 rounded-full flex items-center justify-center mb-4 border border-zinc-800">
            <Lock className="h-8 w-8 text-brand" />
          </div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest text-center">Admin Access</h1>
          <p className="text-zinc-500 font-sans mt-2 text-center text-sm">Sign in with authorized staff credentials</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2">Email Address</label>
            <Input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold tracking-widest text-zinc-400 uppercase mb-2">Password</label>
            <Input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-zinc-900 border-zinc-800 focus-visible:ring-brand text-white"
              required
            />
          </div>
          
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded">
              {error}
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-12"
            disabled={loading}
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Authenticate"}
          </Button>
        </form>
      </div>
    </div>
  );
}
