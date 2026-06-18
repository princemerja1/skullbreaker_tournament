"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function GoogleLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createBrowserClient();

  const handleLogin = async () => {
    setIsLoading(true);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(window.location.pathname)}`,
      },
    });
  };

  return (
    <Button
      onClick={handleLogin}
      disabled={isLoading}
      variant="outline"
      className="w-full text-zinc-900 font-bold bg-white hover:bg-zinc-200"
    >
      {isLoading ? "Redirecting..." : "Sign in with Google"}
    </Button>
  );
}
