import { createServiceClient } from "@/lib/supabase/server";
import { AuditLogEntry } from "@/types/qualifier";

/**
 * Logs an administrative event to the audit_logs table.
 * Follows the fire-and-forget pattern: never blocks or fails parent operation.
 */
export async function logAuditEvent(entry: AuditLogEntry): Promise<void> {
  try {
    const supabase = createServiceClient();
    const { error } = await supabase.from("audit_logs").insert({
      actor_id: entry.actor_id,
      actor_email: entry.actor_email || null,
      action: entry.action,
      entity_type: entry.entity_type,
      entity_id: entry.entity_id,
      tournament_id: entry.tournament_id || null,
      previous_state: entry.previous_state || null,
      new_state: entry.new_state || null,
      metadata: entry.metadata || {},
    });

    if (error) {
      console.error("[AuditLog] Failed to record audit log:", error.message, entry);
    }
  } catch (err: any) {
    // Non-blocking, gracefully catch and log error
    console.error("[AuditLog] Unexpected error logging audit event:", err?.message || err);
  }
}
