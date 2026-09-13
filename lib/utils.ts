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

export function getPlacementPoints(rank: number): number {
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
  
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h ? h : 12; // the hour '0' should be '12'
  const hours = String(h).padStart(2, '0');
  
  const minutes = String(d.getMinutes()).padStart(2, '0');
  
  return `${day}/${month}/${year} ${hours}:${minutes} ${ampm}`;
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
