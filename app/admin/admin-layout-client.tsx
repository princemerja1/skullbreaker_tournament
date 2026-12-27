"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  LogOut, 
  PanelLeftClose, 
  PanelLeft,
  LayoutDashboard,
  Trophy,
  Gamepad2,
  Tv,
  FileText,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShieldAlert,
  Building2
} from "lucide-react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import { NotificationCenter } from "@/components/layout/notification-center";

const navItems = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Deals & Orgs", href: "/admin/deals", icon: Building2 },
  { label: "Tournaments", href: "/admin/tournaments", icon: Trophy },
  { label: "Matches", href: "/admin/matches", icon: Gamepad2 },
  { label: "Verify", href: "/admin/verify", icon: ShieldCheck },
  { label: "Bans & DQ", href: "/admin/bans", icon: ShieldAlert },
  { label: "Overlays", href: "/admin/overlay", icon: Tv },
  { label: "CMS & Org", href: "/admin/cms", icon: FileText },
  { label: "Inbox", href: "/admin/inbox", icon: MessageSquare },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminLayoutClient({
  children
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const router = useRouter();
  const pathname = usePathname();

  const handleSignOut = async () => {
    const supabase = createBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row relative">
      {/* Sidebar Container */}
      <aside 
        className={`bg-zinc-950 border-r border-zinc-900 flex flex-col flex-shrink-0 transition-all duration-300 ease-in-out overflow-hidden z-20 ${
          isSidebarOpen 
            ? "w-full md:w-64 opacity-100" 
            : "w-0 md:w-0 opacity-0 border-none pointer-events-none"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-zinc-900 shrink-0">
          <Link href="/" className="font-bold text-lg uppercase tracking-wider text-white truncate">
            SPOURAL <span className="text-brand">Admin</span>
          </Link>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-1.5 text-zinc-500 hover:text-white rounded"
          >
            <PanelLeftClose className="h-5 w-5" />
          </button>
        </div>
        
        <nav className="flex-1 flex flex-col overflow-y-auto py-6 px-4 gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));

            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={`flex items-center gap-3 px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors group shrink-0 ${
                  isActive
                    ? "bg-zinc-900 text-white border-l-2 border-brand font-black"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900/60"
                }`}
              >
                <Icon className={`h-4 w-4 transition-colors shrink-0 ${isActive ? "text-brand" : "group-hover:text-brand"}`} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        
        <div className="p-4 border-t border-zinc-900 shrink-0">
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wider text-zinc-500 hover:text-red-400 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#050505] transition-all duration-300">
        {/* Sticky Header */}
        <header className="h-16 border-b border-zinc-900 flex items-center px-6 gap-4 bg-zinc-950/40 backdrop-blur-md sticky top-0 z-10">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-900/60 transition-colors cursor-pointer shrink-0"
            title={isSidebarOpen ? "Hide Sidebar" : "Unhide Sidebar"}
          >
            {isSidebarOpen ? <PanelLeftClose className="h-5.5 w-5.5" /> : <PanelLeft className="h-5.5 w-5.5" />}
          </button>
          
          <div className="font-bold text-xs uppercase tracking-wider text-zinc-500 font-mono select-none">
            CHARUSAT SPOURAL Operations Panel
          </div>
          
          <div className="flex-grow" />
          
          <div className="flex items-center gap-4">
            <NotificationCenter />
          </div>
        </header>

        {/* Dashboard Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
