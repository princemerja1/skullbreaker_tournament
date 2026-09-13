import { createServiceClient } from "@/lib/supabase/server";

export async function recalculateRanks(): Promise<void> {
  const supabase = createServiceClient();
  const { data: entries } = await supabase
    .from("leaderboard")
    .select("id, total_points, total_placement, total_kills")
    .order("total_points", { ascending: false })
    .order("total_placement", { ascending: false })
    .order("total_kills", { ascending: false });

  if (!entries) return;

  for (let i = 0; i < entries.length; i++) {
    await supabase
      .from("leaderboard")
      .update({ rank: i + 1 })
      .eq("id", entries[i].id);
  }
}
