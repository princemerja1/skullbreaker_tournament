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
      const host = window.location.host.split(":")[0].toLowerCase();
      const hubDomain = (process.env.NEXT_PUBLIC_HUB_DOMAIN || "spoural27.skullbreaker.in").toLowerCase();
      const isMainHost =
        host === hubDomain ||
        host === `www.${hubDomain}` ||
        host === "spoural27.skullbreaker.in" ||
        host.endsWith(".vercel.app") ||
        host === "localhost" ||
        host === "127.0.0.1";
      const hostParts = host.split(".");
      const isSub = !isMainHost && hostParts.length >= 3 && !host.startsWith("www.");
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
