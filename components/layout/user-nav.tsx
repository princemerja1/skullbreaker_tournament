"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { getSubdomainAwareRedirectTo } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import {
  User,
  LogOut,
  Trophy,
  ShieldAlert,
  Building2,
  ChevronDown,
  Loader2,
  Sparkles,
} from "lucide-react";

export function UserNav() {
  const { user, loading, isSuperAdmin, orgRoles, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const pathname = usePathname();

  if (loading) {
    return (
      <div className="h-8 w-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center animate-pulse">
        <Loader2 className="h-3.5 w-3.5 text-zinc-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    // Strip internal proxy prefixes on org/admin subdomains so redirect works correctly
    const cleanPath = pathname ? getSubdomainAwareRedirectTo(pathname) : null;
    const loginHref = cleanPath && cleanPath !== "/login" && !cleanPath.startsWith("/login?")
      ? `/login?redirectTo=${encodeURIComponent(cleanPath)}`
      : "/login";

    return (
      <Link href={loginHref}>
        <Button
          size="sm"
          className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider h-8 px-3.5 shadow-md shadow-brand/20"
        >
          Sign In
        </Button>
      </Link>
    );
  }

  const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture;
  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.gamer_tag ||
    user.email?.split("@")[0] ||
    "Gamer";

  return (
    <div className="relative font-sans" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 transition-colors group"
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={displayName}
            className="h-6 w-6 rounded-full object-cover border border-zinc-700"
          />
        ) : (
          <div className="h-6 w-6 rounded-full bg-brand/20 border border-brand/40 flex items-center justify-center text-brand font-bold text-[10px] uppercase font-mono">
            {displayName.slice(0, 2)}
          </div>
        )}
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 group-hover:text-white max-w-[100px] truncate hidden sm:inline">
          {displayName}
        </span>
        <ChevronDown className={`h-3 w-3 text-zinc-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-xl p-2 shadow-2xl z-50 animate-fade-in-up origin-top-right">
          {/* User Info Header */}
          <div className="p-3 border-b border-zinc-900 bg-zinc-900/40 rounded-lg mb-1.5">
            <p className="text-xs font-bold text-white uppercase tracking-wider truncate">
              {displayName}
            </p>
            <p className="text-[10px] text-zinc-400 font-mono truncate">{user.email}</p>
            {isSuperAdmin && (
              <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-brand/10 text-brand border border-brand/30">
                <Sparkles className="h-2.5 w-2.5" /> Super Admin
              </span>
            )}
          </div>

          {/* Links */}
          <div className="space-y-0.5 text-xs font-bold uppercase tracking-wider">
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
            >
              <Trophy className="h-3.5 w-3.5 text-yellow-500" />
              <span>My Squads & Matches</span>
            </Link>

            {/* Org Admin Links */}
            {orgRoles.map((roleItem) => (
              <Link
                key={roleItem.orgId}
                href={`/o/${roleItem.orgSlug}/admin`}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
              >
                <Building2 className="h-3.5 w-3.5 text-emerald-400" />
                <span className="truncate">{roleItem.orgName} Portal</span>
              </Link>
            ))}

            {/* Super Admin Link */}
            {isSuperAdmin && (
              <Link
                href="/admin"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-brand hover:text-white hover:bg-brand/20 transition-colors"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-brand" />
                <span>Super Admin Panel</span>
              </Link>
            )}
          </div>

          {/* Logout Button */}
          <div className="mt-1.5 pt-1.5 border-t border-zinc-900">
            <button
              onClick={async () => {
                setIsOpen(false);
                await signOut();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors text-xs font-bold uppercase tracking-wider"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
