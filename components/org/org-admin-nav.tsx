"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Trophy, 
  ShieldCheck, 
  Palette, 
  Tv, 
  Activity, 
  Users2,
  FileText,
  CreditCard
} from "lucide-react";

interface NavItemConfig {
  label: string;
  href: string;
  iconName: "dashboard" | "team" | "tournaments" | "verify" | "branding" | "activity" | "overlay" | "policies" | "billing";
}

const ICON_MAP = {
  dashboard: LayoutDashboard,
  team: Users2,
  tournaments: Trophy,
  verify: ShieldCheck,
  branding: Palette,
  activity: Activity,
  overlay: Tv,
  policies: FileText,
  billing: CreditCard,
};

export function OrgAdminNav({ items }: { items: NavItemConfig[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 flex flex-col p-4 gap-1 overflow-y-auto">
      {items.map((item) => {
        const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
        const isActive = pathname === item.href || 
          (item.href !== items[0]?.href && pathname?.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 text-xs font-bold uppercase tracking-wider rounded-lg transition-colors group ${
              isActive
                ? "bg-zinc-900 text-white border-l-2 border-brand font-extrabold"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <Icon className={`h-4 w-4 transition-colors ${isActive ? "text-brand" : "group-hover:text-brand"}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
