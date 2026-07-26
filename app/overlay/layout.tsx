"use client";

import { useEffect } from "react";

export default function OverlayLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Force body to be 100% full screen transparent for OBS Browser Source
    document.body.className = "bg-transparent text-white overflow-hidden font-sans antialiased m-0 p-0 w-full h-full min-h-screen";
    document.documentElement.style.background = "transparent";
    document.documentElement.style.margin = "0";
    document.documentElement.style.padding = "0";
    document.documentElement.style.width = "100%";
    document.documentElement.style.height = "100%";
    
    // Hide the grid pattern
    const gridEl = document.querySelector('.grid-pattern') as HTMLElement;
    if (gridEl) gridEl.style.display = 'none';

  }, []);

  return (
    <div className="bg-transparent w-full h-full min-h-screen overflow-hidden relative m-0 p-0 border-0">
      {children}
    </div>
  );
}
