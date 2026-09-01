"use client";

import { Smartphone } from "lucide-react";

interface InstallAppButtonProps {
  className?: string;
  label?: string;
}

export function InstallAppButton({
  className = "hover:text-brand transition-colors text-xs flex items-center gap-1.5 cursor-pointer",
  label = "Install Mobile App",
}: InstallAppButtonProps) {
  const triggerInstall = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-pwa-install"));
    }
  };

  return (
    <button
      type="button"
      onClick={triggerInstall}
      className={className}
      title="Install SkullBreaker on Android, iOS, or Desktop"
    >
      <Smartphone className="h-3.5 w-3.5 text-brand" />
      <span>{label}</span>
    </button>
  );
}
