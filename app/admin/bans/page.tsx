import { createServiceClient } from "@/lib/supabase/server";
import { BanManagementClient } from "./ban-management-client";
import type { BannedEntity } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminBansPage() {
  const supabase = createServiceClient();

  const { data: bans } = await supabase
    .from("banned_entities")
    .select("*")
    .order("created_at", { ascending: false });

  const formattedBans: BannedEntity[] = (bans || []).map((b: any) => ({
    id: b.id,
    entity_type: b.entity_type,
    entity_value: b.entity_value,
    game: b.game,
    reason: b.reason,
    evidence_url: b.evidence_url,
    ban_type: b.ban_type,
    expires_at: b.expires_at,
    banned_by: b.banned_by,
    is_active: b.is_active,
    created_at: b.created_at,
    updated_at: b.updated_at,
  }));

  return (
    <div className="p-6 md:p-10">
      <BanManagementClient initialBans={formattedBans} />
    </div>
  );
}
