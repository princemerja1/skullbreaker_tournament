"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { WelcomeOnboardingModal } from "@/components/onboarding/welcome-modal";
import { useEffect, useState } from "react";

export function SiteLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSubdomainOrTenant, setIsSubdomainOrTenant] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const host = window.location.host;
      const hostParts = host.split(":")[0].split(".");
      const isSub = hostParts.length >= 3 && !host.startsWith("www.");
      setIsSubdomainOrTenant(isSub);
    }
  }, []);
  
  // Hide header and footer for admin dashboard, OBS overlay sources, org tenant pages, org hub showcase, or if accessing via any subdomain
  const hideLayout =
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/overlay") ||
    pathname?.startsWith("/o/") ||
    pathname?.startsWith("/org") ||
    isSubdomainOrTenant;

  if (hideLayout) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader />
      {children}
      <WelcomeOnboardingModal />
      <SiteFooter />
    </>
  );
}
