"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import dynamic from "next/dynamic";

const SiteFooter = dynamic(() => import("./site-footer").then(mod => mod.SiteFooter), {
  ssr: true,
});

export function SiteLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Hide header and footer for admin dashboard and OBS overlay sources
  const hideLayout = pathname?.startsWith("/admin") || pathname?.startsWith("/overlay");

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
