import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { 
  LayoutDashboard, 
  Trophy, 
  ShieldCheck, 
  Palette, 
  Tv,
  ArrowLeft,
  ExternalLink,
  ShieldAlert
} from "lucide-react";
import { OrgAdminSignOutButton } from "@/components/org/org-admin-signout";

import { hasOrgPermission } from "@/lib/org-permissions";
import { OrgAdminNav } from "@/components/org/org-admin-nav";
import type { Metadata } from "next";

interface Props {
  children: React.ReactNode;
  params: Promise<{ orgSlug: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Organization Admin Portal | CHARUSAT SPOURAL Esports",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function OrgAdminLayout({ children, params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  // 1. If not authenticated, redirect to login with return path
  if (!adminCtx.user) {
    redirect(`/login?redirectTo=/o/${orgSlug}/admin`);
  }

  // 2. If authenticated but not allowed for this org
  if (!adminCtx.allowed || !adminCtx.org) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full glass-card p-8 border border-red-900/50 rounded-2xl text-center space-y-6">
          <div className="h-14 w-14 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center mx-auto text-red-500">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white uppercase tracking-wider">Access Restricted</h1>
            <p className="text-zinc-400 text-xs font-mono mt-2">
              Signed in as <span className="text-white font-bold">{adminCtx.user.email}</span>
            </p>
            <p className="text-zinc-500 text-xs mt-3 leading-relaxed">
              Your account does not have administrator privileges for <strong className="text-zinc-300">{orgSlug}</strong>. Contact the organization owner or CHARUSAT SPOURAL support.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2 border-t border-zinc-900">
            <OrgAdminSignOutButton orgSlug={orgSlug} />
            <Link href={`/o/${orgSlug}`} className="px-4 py-2 bg-zinc-900 text-zinc-300 font-bold text-xs uppercase tracking-wider rounded border border-zinc-800 hover:text-white">
              Return to Org Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const org = adminCtx.org;
  const primaryColor = org.primary_color || "#ef4444";

  const hasOverlayFeature = !!(org.features as any)?.obs_overlays;

  const navItems: Array<{ label: string; href: string; iconName: "dashboard" | "team" | "tournaments" | "verify" | "branding" | "activity" | "overlay" | "policies" | "billing" }> = [
    { label: "Dashboard", href: `/o/${orgSlug}/admin`, iconName: "dashboard" },
  ];

  if (hasOrgPermission(adminCtx.role, "manage_team")) {
    navItems.push({ label: "Team", href: `/o/${orgSlug}/admin/team`, iconName: "team" });
  }

  if (hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    navItems.push({ label: "Tournaments", href: `/o/${orgSlug}/admin/tournaments`, iconName: "tournaments" });
  }

  navItems.push({ label: "Verify Payments", href: `/o/${orgSlug}/admin/verify`, iconName: "verify" });

  navItems.push({ label: "Billing & Credits", href: `/o/${orgSlug}/admin/billing`, iconName: "billing" });

  if (hasOrgPermission(adminCtx.role, "manage_branding")) {
    navItems.push({ label: "Branding", href: `/o/${orgSlug}/admin/branding`, iconName: "branding" });
    navItems.push({ label: "Policies", href: `/o/${orgSlug}/admin/policies`, iconName: "policies" });
  }

  navItems.push({ label: "Activity Log", href: `/o/${orgSlug}/admin/activity`, iconName: "activity" });

  if (hasOverlayFeature && hasOrgPermission(adminCtx.role, "manage_overlays")) {
    navItems.push({ label: "OBS Overlays", href: `/o/${orgSlug}/admin/overlay`, iconName: "overlay" });
  }

  const displayRole = adminCtx.role === "superadmin" ? "SuperAdmin" :
    adminCtx.role === "org_owner" ? "Org Owner" :
    adminCtx.role === "org_moderator" ? "Org Moderator" : "Org Admin";

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row relative font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-zinc-950 border-r border-zinc-900 flex flex-col flex-shrink-0 z-20">
        <div className="h-20 flex items-center px-6 border-b border-zinc-900 gap-3">
          <div 
            className="h-10 w-10 rounded-lg bg-zinc-900 flex items-center justify-center font-bold text-lg flex-shrink-0 overflow-hidden"
          >
            {org.logo_url ? (
              <img src={org.logo_url} alt={org.name} className="h-full w-full object-cover" />
            ) : (
              <span style={{ color: primaryColor }}>{org.name.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-white text-sm leading-tight truncate">{org.name}</h2>
            <span className="text-[10px] text-brand font-mono uppercase tracking-widest block">{displayRole}</span>
          </div>
        </div>

        <OrgAdminNav items={navItems} />

        {/* User profile & sign out */}
        <div className="p-4 border-t border-zinc-900 space-y-2">
          <div className="px-3 py-1.5 rounded bg-zinc-900/40 border border-zinc-900 text-[11px] font-mono text-zinc-400 truncate">
            {adminCtx.user.email}
          </div>
          <Link 
            href={`/o/${orgSlug}`} 
            target="_blank"
            className="flex items-center justify-between px-3 py-2 text-xs font-mono text-zinc-400 hover:text-white bg-zinc-900/60 rounded border border-zinc-800"
          >
            <span>Public Portal</span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
          </Link>
          <OrgAdminSignOutButton orgSlug={orgSlug} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-[#050505] min-w-0">
        {children}
      </main>
    </div>
  );
}
