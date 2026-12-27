"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { KeyRound, UserPlus } from "lucide-react";

export function GoogleLogin({ showEmailOption = true }: { showEmailOption?: boolean }) {
  const currentPath =
    typeof window !== "undefined"
      ? encodeURIComponent(window.location.pathname + window.location.search)
      : "";

  const signInHref = `/login${currentPath ? `?redirectTo=${currentPath}` : ""}`;
  const signUpHref = `/login?mode=signup${currentPath ? `&redirectTo=${currentPath}` : ""}`;

  return (
    <div className="space-y-3 w-full font-sans">
      <Link href={signInHref} className="block">
        <Button
          type="button"
          className="w-full bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-11 flex items-center justify-center gap-2 shadow-md shadow-brand/20"
        >
          <KeyRound className="h-4 w-4" />
          Sign In with Username & Password
        </Button>
      </Link>

      {showEmailOption && (
        <Link href={signUpHref} className="block">
          <Button
            type="button"
            variant="outline"
            className="w-full bg-zinc-900/80 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800 text-xs font-bold uppercase tracking-wider h-10 flex items-center justify-center gap-2"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Username Account
          </Button>
        </Link>
      )}
    </div>
  );
}
