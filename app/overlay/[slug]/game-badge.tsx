"use client";

import { Flame, Shield, Swords, Gamepad2 } from "lucide-react";

export function GameBadge({ game, size = "md" }: { game?: string; size?: "sm" | "md" | "lg" }) {
  const normalizedGame = (game || "BGMI").toUpperCase();

  const isBGMI = normalizedGame.includes("BGMI") || normalizedGame.includes("PUBG");
  const isFreeFire = normalizedGame.includes("FREE FIRE") || normalizedGame.includes("FF");
  const isValorant = normalizedGame.includes("VALORANT");

  const sizeClasses = size === "sm" 
    ? "px-3 py-1 text-xs gap-1.5" 
    : size === "lg" 
    ? "px-6 py-2.5 text-lg gap-3" 
    : "px-4 py-1.5 text-sm gap-2";

  return (
    <div className={`inline-flex items-center font-oswald font-bold uppercase tracking-widest rounded-full border shadow-lg backdrop-blur-md ${sizeClasses} ${
      isBGMI
        ? "bg-amber-500/10 border-amber-500/50 text-amber-400 shadow-amber-500/20"
        : isFreeFire
        ? "bg-orange-500/10 border-orange-500/50 text-orange-400 shadow-orange-500/20"
        : isValorant
        ? "bg-red-500/10 border-red-500/50 text-red-400 shadow-red-500/20"
        : "bg-brand/10 border-brand/50 text-brand shadow-brand/20"
    }`}>
      {isBGMI && <Flame className="w-4 h-4 text-amber-500 animate-pulse" />}
      {isFreeFire && <Shield className="w-4 h-4 text-orange-500 animate-pulse" />}
      {isValorant && <Swords className="w-4 h-4 text-red-500 animate-pulse" />}
      {!isBGMI && !isFreeFire && !isValorant && <Gamepad2 className="w-4 h-4 text-brand animate-pulse" />}
      <span>{game || "BGMI"} OFFICIAL BROADCAST</span>
    </div>
  );
}
