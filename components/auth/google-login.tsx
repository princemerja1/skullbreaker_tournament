"use client";

import { useState } from "react";
import Link from "next/link";
import { createBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, Mail } from "lucide-react";

export function GoogleLogin({ showEmailOption = true }: { showEmailOption?: boolean }) {
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createBrowserClient();

  const handleLogin = async () => {
    setIsLoading(true);
    const nextPath = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
      },
    });
  };

  const currentPath = typeof window !== "undefined" ? encodeURIComponent(window.location.pathname + window.location.search) : "";

  return (
    <div className="space-y-3 w-full font-sans">
      <Button
        onClick={handleLogin}
        disabled={isLoading}
        variant="outline"
        className="w-full text-black font-bold uppercase tracking-wider bg-white hover:bg-zinc-200 h-11 flex items-center justify-center gap-2 border-none shadow-md"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-black" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
        )}
        {isLoading ? "Redirecting..." : "Sign in with Google"}
      </Button>

      {showEmailOption && (
        <Link href={`/login${currentPath ? `?redirectTo=${currentPath}` : ""}`} className="block">
          <Button
            type="button"
            variant="outline"
            className="w-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800 text-xs font-bold uppercase tracking-wider h-10 flex items-center justify-center gap-2"
          >
            <Mail className="h-3.5 w-3.5" />
            Sign in with Email & Password
          </Button>
        </Link>
      )}
    </div>
  );
}
