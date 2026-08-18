import { createServiceClient } from "@/lib/supabase/server";

export async function logOrgAudit(
  orgId: string,
  userId: string | null,
  action: string,
  details: Record<string, any> = {}
) {
  try {
    const supabase = createServiceClient();
    await supabase.from("org_audit_log").insert([{
      org_id: orgId,
      user_id: userId,
      action,
      details,
    }]);
  } catch (err) {
    console.error("[OrgAudit] Failed to log:", action, err);
  }
}
