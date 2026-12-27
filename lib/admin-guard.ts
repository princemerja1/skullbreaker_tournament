import { createClient, createServiceClient } from "@/lib/supabase/server";
import { hasOrgPermission, type OrgPermission } from "@/lib/org-permissions";
import type { OrgRole } from "@/types/org";

export interface PlatformAdminContext {
  user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  };
  role: "superadmin" | "tournament_admin" | "content_manager" | string;
  isOrgScoped?: boolean;
  orgId?: string | null;
}

/**
 * Validates that the active session caller is authenticated and possesses
 * a recognized platform administrator role in `admin_roles`.
 * 
 * - Uses `createClient()` (reads auth cookie from active request headers)
 * - Uses `maybeSingle()` (avoids throwing PGRST116 on non-admin users)
 * - Fails closed: throws descriptive Error if session is missing or role is unauthorized
 */
export async function requirePlatformAdmin(allowedRoles?: string[]): Promise<PlatformAdminContext> {
  const userClient = await createClient();
  const {
    data: { user },
  } = await userClient.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized: Administrator login required.");
  }

  const serviceClient = createServiceClient();
  const { data: adminRecord, error } = await serviceClient
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !adminRecord) {
    throw new Error("Forbidden: You do not have platform administrator privileges.");
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(adminRecord.role)) {
    throw new Error(`Forbidden: Role '${adminRecord.role}' is not authorized for this operation.`);
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    role: adminRecord.role,
    isOrgScoped: false,
    orgId: null,
  };
}

/**
 * Authorizes either a platform administrator (`admin_roles`) OR an active
 * organization administrator (`org_admin_roles`) with the requested permission
 * for the target tournament (resolved by tournamentId, slug, or matchId).
 */
export async function requireTournamentManager(options: {
  tournamentId?: string;
  slug?: string;
  matchId?: string;
  permission?: OrgPermission;
}): Promise<PlatformAdminContext> {
  const userClient = await createClient();
  const {
    data: { user },
  } = await userClient.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized: Administrator login required.");
  }

  const serviceClient = createServiceClient();

  // 1. Check platform superadmin / tournament admin first
  const { data: adminRecord } = await serviceClient
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminRecord) {
    return {
      user: {
        id: user.id,
        email: user.email,
        user_metadata: user.user_metadata,
      },
      role: adminRecord.role,
      isOrgScoped: false,
      orgId: null,
    };
  }

  // 2. Resolve target tournament's org_id
  let tournamentId = options.tournamentId;
  if (!tournamentId && options.matchId) {
    const { data: matchRow } = await serviceClient
      .from("tournament_matches")
      .select("tournament_id")
      .eq("id", options.matchId)
      .maybeSingle();
    tournamentId = matchRow?.tournament_id || undefined;
  }

  let tournamentQuery = serviceClient
    .from("tournaments")
    .select("id, org_id, organizations(id, deal_status)");

  if (tournamentId) {
    tournamentQuery = tournamentQuery.eq("id", tournamentId);
  } else if (options.slug) {
    tournamentQuery = tournamentQuery.eq("slug", options.slug);
  } else {
    throw new Error("Forbidden: You do not have platform administrator privileges.");
  }

  const { data: tournament } = await tournamentQuery.maybeSingle();
  const org = Array.isArray(tournament?.organizations)
    ? tournament?.organizations[0]
    : (tournament?.organizations as any);

  if (!tournament?.org_id || !org || org.deal_status !== "active") {
    throw new Error("Forbidden: You do not have administrator privileges for this tournament.");
  }

  const { data: orgRole } = await serviceClient
    .from("org_admin_roles")
    .select("role")
    .eq("org_id", tournament.org_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const requiredPerm: OrgPermission = options.permission || "manage_matches";
  if (!orgRole || !hasOrgPermission(orgRole.role as OrgRole, requiredPerm)) {
    throw new Error("Forbidden: Insufficient organization permissions for this operation.");
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: user.user_metadata,
    },
    role: orgRole.role,
    isOrgScoped: true,
    orgId: tournament.org_id,
  };
}
