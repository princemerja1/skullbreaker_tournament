"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { useEffect, useState } from "react";

export function SiteLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isAdminDomain, setIsAdminDomain] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.host;
      setIsAdminDomain(host === "admin.skullbreaker.in" || host.startsWith("admin."));
    }
  }, []);
  
  // Hide header and footer for admin dashboard, OBS overlay sources, org tenant pages, or if accessing via admin subdomain
  const hideLayout = pathname?.startsWith("/admin") || pathname?.startsWith("/overlay") || pathname?.startsWith("/o/") || isAdminDomain;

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
