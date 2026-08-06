export type DealStatus = "pending" | "active" | "suspended" | "expired";
export type OrgRole = "org_owner" | "org_admin" | "org_moderator";

export interface OrganizationFeatures {
  obs_overlays?: boolean;
  custom_branding?: boolean;
  live_streaming?: boolean;
  ban_system?: boolean;
  max_tournaments?: number;
  max_teams_per_tournament?: number;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  accent_color: string;
  dark_bg_color: string;
  banner_url: string | null;
  tagline: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  payment_upi_id: string | null;
  payment_qr_url: string | null;
  social_links: Record<string, string>;
  deal_status: DealStatus;
  deal_notes: string | null;
  features: OrganizationFeatures;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrgAdminRole {
  id: string;
  org_id: string;
  user_id: string;
  role: OrgRole;
  invited_by?: string | null;
  created_at: string;
  organization?: Organization;
}

export interface OrgAuditLog {
  id: string;
  org_id: string;
  user_id: string | null;
  action: string;
  details: Record<string, any>;
  created_at: string;
}

export interface OrgBranding {
  orgId: string | null;
  orgSlug: string | null;
  orgName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  accentColor: string;
  darkBgColor: string;
  bannerUrl: string | null;
  tagline: string | null;
  paymentUpiId: string | null;
  paymentQrUrl: string | null;
  socialLinks: Record<string, string>;
  features: OrganizationFeatures;
  dealStatus: DealStatus | "active";
}
