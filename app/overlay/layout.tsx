"use client";

import { useEffect } from "react";

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Force body to be fully transparent for OBS Browser Source
    document.body.className = "bg-transparent text-white overflow-hidden font-sans antialiased";
    document.documentElement.style.background = "transparent";
    
    // Hide the grid pattern
    const gridEl = document.querySelector('.grid-pattern') as HTMLElement;
    if (gridEl) gridEl.style.display = 'none';

  }, []);

  return (
    <div className="bg-transparent w-full h-full min-h-screen">
      {children}
    </div>
  );
}
