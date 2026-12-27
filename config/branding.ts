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
  eventLogoUrl: string;
  logoSquareUrl: string;
  faviconUrl: string;
  defaultBannerUrl: string;
}

export interface BrandingConfig {
  appName: string;
  shortName: string;
  universityName: string;
  eventName: string;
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
  appName: process.env.NEXT_PUBLIC_APP_NAME || "CHARUSAT SPOURAL Esports",
  shortName: process.env.NEXT_PUBLIC_SHORT_NAME || "SPOURAL",
  universityName: process.env.NEXT_PUBLIC_UNIVERSITY_NAME || "CHARUSAT",
  eventName: process.env.NEXT_PUBLIC_EVENT_NAME || "SPOURAL",
  tagline: process.env.NEXT_PUBLIC_TAGLINE || "CHARUSAT Annual Sports & Esports Championship — SPOURAL",
  description:
    process.env.NEXT_PUBLIC_DESCRIPTION ||
    "Official esports tournament portal for SPOURAL at Charotar University of Science and Technology (CHARUSAT), featuring automated qualifiers, multi-stage brackets, live point tables, MVP counters, and broadcast overlays.",
  organization: {
    name: process.env.NEXT_PUBLIC_ORG_NAME || "CHARUSAT — SPOURAL Organizing Committee",
    website: process.env.NEXT_PUBLIC_ORG_WEBSITE || "https://www.charusat.ac.in",
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "skullbreakerrv@gmail.com",
    supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 97247 68500",
    address: "Esports Arena, Tech Hub",
  },
  urls: {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://spoural27.skullbreaker.in",
    docsUrl: process.env.NEXT_PUBLIC_DOCS_URL || "/docs",
    repoUrl: process.env.NEXT_PUBLIC_REPO_URL || "https://github.com/charusat/spoural-esports",
    hubDomain: process.env.NEXT_PUBLIC_HUB_DOMAIN || "spoural27.skullbreaker.in",
    discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL || "https://discord.gg/esports",
    twitterUrl: process.env.NEXT_PUBLIC_TWITTER_URL || "https://twitter.com/thecharusat",
    instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/thecharusat",
    youtubeUrl: process.env.NEXT_PUBLIC_YOUTUBE_URL || "https://www.youtube.com/@charusatuniversity",
    githubUrl: process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com",
  },
  theme: {
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || "#0066b3", // CHARUSAT Blue
    accentColor: process.env.NEXT_PUBLIC_ACCENT_COLOR || "#38bdf8",  // Sky-400
    backgroundColor: "#09090b",                                      // Zinc-950
    surfaceColor: "#18181b",                                         // Zinc-900
    fontFamily: "var(--font-sans)",
  },
  assets: {
    logoUrl: process.env.NEXT_PUBLIC_UNIVERSITY_LOGO_URL || "/logos/charusat-logo.svg",
    eventLogoUrl: process.env.NEXT_PUBLIC_EVENT_LOGO_URL || "/logos/spoural-logo.svg",
    logoSquareUrl: process.env.NEXT_PUBLIC_SQUARE_LOGO_URL || "/logos/spoural-icon.svg",
    faviconUrl: "/favicon.ico",
    defaultBannerUrl: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1200",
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

