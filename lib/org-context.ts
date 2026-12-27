import { createServiceClient } from "@/lib/supabase/server";
import { branding } from "@/config/branding";
import type { Organization, OrgBranding } from "@/types/org";

export const DEFAULT_PLATFORM_BRANDING: OrgBranding = {
  orgId: null,
  orgSlug: null,
  orgName: branding.appName,
  logoUrl: branding.assets.logoUrl,
  faviconUrl: branding.assets.logoSquareUrl,
  primaryColor: "#0066b3",
  accentColor: "#38bdf8",
  darkBgColor: "#09090b",
  bannerUrl: null,
  tagline: branding.tagline,
  paymentUpiId: "princemerja@yesfam",
  paymentQrUrl: null,
  contactEmail: "skullbreakerrv@gmail.com",
  contactPhone: "+91 97247 68500",
  websiteUrl: branding.organization.website,
  socialLinks: {
    youtube: "https://youtube.com/@5kullbreaker",
    instagram: "https://www.instagram.com/skullbreakerrv",
    discord: "https://discord.gg/EM9Unap9gZ",
  },
  features: {
    obs_overlays: true,
    custom_branding: true,
    live_streaming: true,
    ban_system: true,
  },
  dealStatus: "active",
};

export async function getOrganizationBySlug(slug: string): Promise<Organization | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return null;
  }

  return data as Organization;
}

export async function getOrgBranding(orgSlug?: string | null): Promise<OrgBranding> {
  if (!orgSlug) return DEFAULT_PLATFORM_BRANDING;

  const org = await getOrganizationBySlug(orgSlug);
  if (!org || org.deal_status === "suspended" || org.deal_status === "expired") {
    return DEFAULT_PLATFORM_BRANDING;
  }

  return {
    orgId: org.id,
    orgSlug: org.slug,
    orgName: org.name,
    logoUrl: org.logo_url || DEFAULT_PLATFORM_BRANDING.logoUrl,
    faviconUrl: org.favicon_url || DEFAULT_PLATFORM_BRANDING.faviconUrl,
    primaryColor: org.primary_color || "#ef4444",
    accentColor: org.accent_color || "#f97316",
    darkBgColor: org.dark_bg_color || "#09090b",
    bannerUrl: org.banner_url,
    tagline: org.tagline || DEFAULT_PLATFORM_BRANDING.tagline,
    paymentUpiId: org.payment_upi_id || null,
    paymentQrUrl: org.payment_qr_url || null,
    contactEmail: org.contact_email || null,
    contactPhone: org.contact_phone || null,
    websiteUrl: org.website_url || null,
    socialLinks: (org.social_links as Record<string, string>) || {},
    features: org.features || {},
    dealStatus: org.deal_status,
  };
}
