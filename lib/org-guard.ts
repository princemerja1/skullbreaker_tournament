import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getOrganizationBySlug } from "./org-context";
import type { Organization, OrgRole } from "@/types/org";

export interface OrgAdminContext {
  allowed: boolean;
  user: any | null;
  org: Organization | null;
  role: OrgRole | "superadmin" | null;
  isSuperAdmin: boolean;
}

export async function getOrgAdminContext(orgSlug: string): Promise<OrgAdminContext> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { allowed: false, user: null, org: null, role: null, isSuperAdmin: false };
  }

  const serviceClient = createServiceClient();

  // Check if user is SuperAdmin in main platform
  const { data: superAdminRole } = await serviceClient
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  const isSuperAdmin = !!superAdminRole;

  // Fetch Organization by slug
  const org = await getOrganizationBySlug(orgSlug);

  if (!org) {
    return { allowed: false, user, org: null, role: null, isSuperAdmin };
  }

  // SuperAdmin gets access to all orgs
  if (isSuperAdmin) {
    return { allowed: true, user, org, role: "superadmin", isSuperAdmin: true };
  }

  // Org must be active for org admins
  if (org.deal_status !== "active") {
    return { allowed: false, user, org, role: null, isSuperAdmin: false };
  }

  // Check user role in org_admin_roles
  const { data: orgRole } = await serviceClient
    .from("org_admin_roles")
    .select("role")
    .eq("org_id", org.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!orgRole) {
    return { allowed: false, user, org, role: null, isSuperAdmin: false };
  }

  return {
    allowed: true,
    user,
    org,
    role: orgRole.role as OrgRole,
    isSuperAdmin: false,
  };
}
