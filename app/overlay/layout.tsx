"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isIndexPage = pathname === "/overlay";

  useEffect(() => {
    if (isIndexPage) return;

    // Force body to be transparent & scroll-locked for OBS Browser Source
    document.body.className = "bg-transparent text-white overflow-hidden font-sans antialiased m-0 p-0";
    document.documentElement.style.background = "transparent";
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.body.style.background = "transparent";
    
    // Hide the grid pattern
    const gridEl = document.querySelector(".grid-pattern") as HTMLElement | null;
    if (gridEl) gridEl.style.display = "none";
  }, [isIndexPage]);

  if (isIndexPage) {
    return <div className="min-h-screen w-full">{children}</div>;
  }

  return (
    <div className="bg-transparent overflow-hidden relative m-0 p-0 border-0">
      {children}
    </div>
  );
}
