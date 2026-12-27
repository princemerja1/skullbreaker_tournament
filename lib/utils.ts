import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return phone;
}

export function getPlacementPoints(rank: number, pointSystem?: any): number {
  if (!rank || rank <= 0) return 0;
  const placementMap = pointSystem?.placement;
  if (placementMap && typeof placementMap === "object" && Object.keys(placementMap).length > 0) {
    const configured = placementMap[String(rank)];
    return configured !== undefined ? Number(configured) || 0 : 0;
  }
  if (rank === 1) return 10;
  if (rank === 2) return 6;
  if (rank === 3) return 5;
  if (rank === 4) return 4;
  if (rank === 5) return 3;
  if (rank === 6) return 2;
  if (rank === 7) return 1;
  if (rank === 8) return 1;
  return 0;
}

export function calculateMatchPoints(
  placement: number,
  kills: number,
  penaltyPoints = 0,
  pointSystem?: any
): number {
  const killMult =
    pointSystem?.kill_points !== undefined ? Number(pointSystem.kill_points) : 1;
  const placePts = getPlacementPoints(placement, pointSystem);
  const safeKills = Number(kills) || 0;
  const safePenalty = Math.max(0, Number(penaltyPoints) || 0);
  return placePts + safeKills * (Number.isFinite(killMult) ? killMult : 1) - safePenalty;
}

export function normalizeRoundName(name: string | null | undefined): string {
  return (name || "").trim();
}

export function formatRank(rank: number): string {
  if (!rank || rank <= 0) return "—";
  const j = rank % 10, k = rank % 100;
  if (j === 1 && k !== 11) return rank + "st";
  if (j === 2 && k !== 12) return rank + "nd";
  if (j === 3 && k !== 13) return rank + "rd";
  return rank + "th";
}
export function getSlotNo(registrationId: string | null | undefined): number {
  if (!registrationId) return 999;
  const match = registrationId.match(/CTX-BGMI-(\d+)/);
  return match ? parseInt(match[1], 10) + 4 : 999;
}

export function formatDateTime(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "TBA";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "TBA";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .replace(",", "")
    .toUpperCase();
}

/**
 * Converts a database UTC ISO date string into local YYYY-MM-DDTHH:mm string
 * for <input type="datetime-local"> in the Indian Standard Time (IST) zone.
 */
export function formatDateTimeInput(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";

  // Convert to IST timestamp
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(d.getTime() + istOffset);
  return istTime.toISOString().slice(0, 16);
}

/**
 * Parses a datetime-local input string (YYYY-MM-DDTHH:mm) as IST and returns a standard ISO UTC string.
 */
export function parseDateTimeLocalToISO(val: string | null | undefined): string | null {
  if (!val || !val.trim()) return null;
  const trimmed = val.trim();
  // If already contains offset or Z, parse as-is
  if (trimmed.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(trimmed).toISOString();
  }
  // Treat standard datetime-local input as IST (+05:30)
  return new Date(`${trimmed}:00+05:30`).toISOString();
}

export function extractWhatsAppLink(raw: string | null | undefined): string | null {
  if (!raw) return null;
  // Remove invisible marks (like \u200E, \u200F, \uFEFF)
  const clean = raw.replace(/[\u200E\u200F\uFEFF]/g, "").trim();
  // Find URL matching chat.whatsapp.com or wa.me
  const match = clean.match(/https?:\/\/(?:chat\.whatsapp\.com|wa\.me)\/[^\s]+/i);
  if (match) return match[0];
  if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
  return null;
}
