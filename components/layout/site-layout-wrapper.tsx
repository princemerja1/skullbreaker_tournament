"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

export function SiteLayoutWrapper({
  children,
  isAdminDomain = false,
}: {
  children: React.ReactNode;
  isAdminDomain?: boolean;
}) {
  const pathname = usePathname();
  
  // Hide header and footer for admin dashboard, OBS overlay sources, or if accessing via admin subdomain
  const hideLayout = pathname?.startsWith("/admin") || pathname?.startsWith("/overlay") || isAdminDomain;

  if (hideLayout) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}
