# Complete Rebranding & Identity Customization Guide

This guide explains how to customize the platform's visual identity, organization metadata, themes, links, and branding assets without modifying core application business logic.

---

## 1. Single Authoritative Source of Truth: `config/branding.ts`

All branding and organization settings are configured in [`config/branding.ts`](file:///e:/Projects/CodeLab/Web_Apps/skullbreaker_tournament/config/branding.ts).

```typescript
import { BrandingConfig } from "@/config/branding";

export const branding: BrandingConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Your Esports League",
  shortName: process.env.NEXT_PUBLIC_SHORT_NAME || "YourLeague",
  tagline: "Premier Competitive Esports Tournaments",
  description: "Automated brackets, qualifiers, and live esports tournament operations.",
  organization: {
    name: "Your League Inc.",
    website: "https://yourleague.gg",
    supportEmail: "contact@yourleague.gg",
    supportPhone: "+1 (555) 019-2834",
    address: "123 Gaming Boulevard, Suite 400",
  },
  urls: {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://yourleague.gg",
    docsUrl: "/docs",
    repoUrl: "https://github.com/your-org/tournament-platform",
    hubDomain: "yourleague.gg",
    discordUrl: "https://discord.gg/yourserver",
    twitterUrl: "https://twitter.com/yourhandle",
    instagramUrl: "https://instagram.com/yourhandle",
    youtubeUrl: "https://youtube.com/@yourchannel",
  },
  theme: {
    primaryColor: "#dc2626", // Hex code for primary brand color
    accentColor: "#f97316",  // Accent highlights
    backgroundColor: "#09090b",
    surfaceColor: "#18181b",
    fontFamily: "var(--font-sans)",
  },
  assets: {
    logoUrl: "/logos/brand-logo.webp",
    logoSquareUrl: "/logos/brand-icon.webp",
    faviconUrl: "/favicon.ico",
    defaultBannerUrl: "https://your-cdn.com/banner.jpg",
    pwaIcon192: "/icon-192.png",
    pwaIcon512: "/icon-512.png",
    maskableIcon512: "/icon-maskable-512.png",
  },
  version: "1.0.0",
};
```

---

## 2. Rebranding via Environment Variables

You can customize the platform entirely via `.env.local` without touching TypeScript code:

```env
NEXT_PUBLIC_APP_NAME="Vanguard Pro Series"
NEXT_PUBLIC_SHORT_NAME="Vanguard"
NEXT_PUBLIC_TAGLINE="Tier-1 Esports Championships"
NEXT_PUBLIC_DESCRIPTION="Official registration and live tournament tracking portal for Vanguard."
NEXT_PUBLIC_ORG_NAME="Vanguard Gaming International"
NEXT_PUBLIC_ORG_WEBSITE="https://vanguard.gg"
NEXT_PUBLIC_SUPPORT_EMAIL="support@vanguard.gg"
NEXT_PUBLIC_SUPPORT_PHONE="+1-800-555-0199"
NEXT_PUBLIC_APP_URL="https://tournaments.vanguard.gg"
NEXT_PUBLIC_PRIMARY_COLOR="#2563eb"
NEXT_PUBLIC_ACCENT_COLOR="#38bdf8"
```

---

## 3. Replacing Brand Media Assets

Place your assets in `/public/`:

1. **Header Logo**: Save as `/public/SkullBreaker.webp` or customize `assets.logoUrl` in `config/branding.ts`.
2. **Square Logo / Mobile Icon**: Save as `/public/SB.webp` or set `assets.logoSquareUrl`.
3. **PWA Icons**: Replace `/public/icon-192.png` (192x192 PNG) and `/public/icon-512.png` (512x512 PNG).
4. **Favicon**: Replace `/public/favicon.ico`.

---

## 4. Multi-Tenant Organization Independence

The platform features built-in multi-tenancy (`/o/[orgSlug]`):
- Every tenant organization hosted on the platform can configure its own primary color, accent color, dark background, logo URL, UPI payment ID, and custom policies (`org_policies` table).
- Global platform branding acts as the default fallback and powers top-level shared surfaces (`/tournaments`, `/rules`, `/manifest.json`, header, footer).

