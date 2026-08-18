import type { OrgRole } from "@/types/org";

export type OrgPermission =
  | "manage_branding"
  | "manage_tournaments"
  | "manage_matches"
  | "verify_payments"
  | "manage_team"
  | "view_dashboard"
  | "view_activity"
  | "manage_overlays"
  | "delete_tournament";

const ROLE_PERMISSIONS: Record<OrgRole, OrgPermission[]> = {
  org_owner: [
    "manage_branding", "manage_tournaments", "manage_matches",
    "verify_payments", "manage_team", "view_dashboard",
    "view_activity", "manage_overlays", "delete_tournament"
  ],
  org_admin: [
    "manage_tournaments", "manage_matches", "verify_payments",
    "view_dashboard", "view_activity", "manage_overlays"
  ],
  org_moderator: [
    "verify_payments", "view_dashboard", "view_activity"
  ],
};

export function hasOrgPermission(
  role: OrgRole | "superadmin" | null,
  permission: OrgPermission
): boolean {
  if (role === "superadmin") return true;
  if (!role) return false;
  return ROLE_PERMISSIONS[role as OrgRole]?.includes(permission) ?? false;
}
