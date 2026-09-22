import { createClient, createServiceClient } from "@/lib/supabase/server";

export interface PlatformAdminContext {
  user: {
    id: string;
    email?: string;
    user_metadata?: Record<string, unknown>;
  };
  role: "superadmin" | "tournament_admin" | "content_manager" | string;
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
  };
}
