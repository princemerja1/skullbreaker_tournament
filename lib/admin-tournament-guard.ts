import { createClient, createServiceClient } from "@/lib/supabase/server";

/**
 * Checks if a tournament slug ends with "-admin" and if so,
 * verifies the current user has an admin role.
 * Returns true if access is allowed, false if it should be blocked.
 */
export async function isAdminTournamentAccessAllowed(slug: string): Promise<boolean> {
  if (!slug.endsWith("-admin")) {
    return true; // Not an admin-only tournament
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return false; // Not logged in
  }

  // Verify admin role using the service client (bypasses RLS)
  const adminSupabase = createServiceClient();
  const { data: adminRole } = await adminSupabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  return !!adminRole;
}

/**
 * Checks if the current user is an admin.
 * Used by the tournaments list page to decide whether to show admin-only tournaments.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return false;
  }

  const adminSupabase = createServiceClient();
  const { data: adminRole } = await adminSupabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  return !!adminRole;
}
