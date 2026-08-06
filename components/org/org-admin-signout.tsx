"use client";

import { LogOut } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export function OrgAdminSignOutButton({ orgSlug }: { orgSlug: string }) {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    router.push(`/login?redirectTo=/o/${orgSlug}/admin`);
    router.refresh();
  };

  return (
    <button
      onClick={handleSignOut}
      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-mono text-zinc-500 hover:text-red-400 transition-colors"
    >
      <LogOut className="h-3.5 w-3.5" /> Sign Out
    </button>
  );
}
