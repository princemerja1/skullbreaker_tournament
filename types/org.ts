export type DealStatus = "pending" | "active" | "suspended" | "expired";
export type OrgRole = "org_owner" | "org_admin" | "org_moderator";

export type BillingCycle = "free" | "monthly" | "annual" | "rev_share" | "custom";

export interface OrganizationFeatures {
  obs_overlays?: boolean;
  custom_branding?: boolean;
  live_streaming?: boolean;
  ban_system?: boolean;
  custom_domain?: boolean;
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
  deal_expires_at?: string | null;
  commission_rate?: number;
  billing_cycle?: BillingCycle;
  is_archived?: boolean;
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
  contactEmail: string | null;
  contactPhone: string | null;
  websiteUrl: string | null;
  socialLinks: Record<string, string>;
  features: OrganizationFeatures;
  dealStatus: DealStatus | "active";
}

export interface OrgWallet {
  id: string;
  org_id: string;
  tournament_credits: number;
  total_credits_purchased: number;
  total_credits_used: number;
  updated_at: string;
}

export interface OrgCreditTransaction {
  id: string;
  org_id: string;
  type: "topup" | "tournament_create" | "tournament_refund" | "admin_grant" | "admin_deduct";
  credits_delta: number;
  amount_inr: number;
  plan_id: string | null;
  payment_utr: string | null;
  payment_screenshot_url: string | null;
  status: "pending" | "completed" | "rejected";
  notes: string | null;
  tournament_id: string | null;
  performed_by: string | null;
  created_at: string;
}

export interface PrepaidPlan {
  id: string;
  name: string;
  price_inr: number;
  tournament_credits: number;
  max_teams_per_tournament: number;
  badge_text?: string | null;
  features: OrganizationFeatures;
  is_active: boolean;
  sort_order: number;
}

