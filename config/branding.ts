/**
 * Centralized Application Branding and Identity Configuration
 * Single authoritative source of truth for platform identity, links, themes, and metadata.
 */

export interface OrganizationContact {
  name: string;
  website: string;
  supportEmail: string;
  supportPhone?: string;
  address?: string;
  gstin?: string;
}

export interface SocialLinks {
  discordUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  githubUrl?: string;
}

export interface ThemeColors {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  fontFamily: string;
}

export interface BrandingAssets {
  logoUrl: string;
  logoSquareUrl: string;
  faviconUrl: string;
  defaultBannerUrl: string;
  pwaIcon192: string;
  pwaIcon512: string;
  maskableIcon512: string;
}

export interface BrandingConfig {
  appName: string;
  shortName: string;
  tagline: string;
  description: string;
  organization: OrganizationContact;
  urls: {
    appUrl: string;
    docsUrl: string;
    repoUrl: string;
    hubDomain: string;
  } & SocialLinks;
  theme: ThemeColors;
  assets: BrandingAssets;
  version: string;
}

export const branding: BrandingConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "Skullbreaker Esports",
  shortName: process.env.NEXT_PUBLIC_SHORT_NAME || "Skullbreaker",
  tagline: process.env.NEXT_PUBLIC_TAGLINE || "Competitive Esports Tournament Platform",
  description:
    process.env.NEXT_PUBLIC_DESCRIPTION ||
    "Production-ready competitive esports tournament platform featuring automated qualifiers, multi-stage brackets, OCR scoreboard parsing, and real-time live overlays.",
  organization: {
    name: process.env.NEXT_PUBLIC_ORG_NAME || "Skullbreaker Esports Platform",
    website: process.env.NEXT_PUBLIC_ORG_WEBSITE || "https://skullbreaker.in",
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@skullbreaker.in",
    supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 97247 68500",
    address: "Esports Arena, Tech Hub",
  },
  urls: {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    docsUrl: process.env.NEXT_PUBLIC_DOCS_URL || "/docs",
    repoUrl: process.env.NEXT_PUBLIC_REPO_URL || "https://github.com/skullbreaker/tournament-platform",
    hubDomain: process.env.NEXT_PUBLIC_HUB_DOMAIN || "skullbreaker.in",
    discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL || "https://discord.gg/esports",
    twitterUrl: process.env.NEXT_PUBLIC_TWITTER_URL || "https://twitter.com",
    instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com",
    youtubeUrl: process.env.NEXT_PUBLIC_YOUTUBE_URL || "https://youtube.com",
    githubUrl: process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com",
  },
  theme: {
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || "#dc2626", // Red-600
    accentColor: process.env.NEXT_PUBLIC_ACCENT_COLOR || "#f97316",  // Orange-500
    backgroundColor: "#09090b",                                      // Zinc-950
    surfaceColor: "#18181b",                                         // Zinc-900
    fontFamily: "var(--font-sans)",
  },
  assets: {
    logoUrl: "/SkullBreaker.webp",
    logoSquareUrl: "/SB.webp",
    faviconUrl: "/favicon.ico",
    defaultBannerUrl: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1200",
    pwaIcon192: "/icon-192.png",
    pwaIcon512: "/icon-512.png",
    maskableIcon512: "/icon-maskable-512.png",
  },
  version: "1.0.0",
};

/**
 * Returns current branding, allowing tenant-specific or runtime overrides
 */
export function getBranding(overrides?: Partial<BrandingConfig>): BrandingConfig {
  if (!overrides) return branding;
  return {
    ...branding,
    ...overrides,
    organization: { ...branding.organization, ...(overrides.organization || {}) },
    urls: { ...branding.urls, ...(overrides.urls || {}) },
    theme: { ...branding.theme, ...(overrides.theme || {}) },
    assets: { ...branding.assets, ...(overrides.assets || {}) },
  };
}

