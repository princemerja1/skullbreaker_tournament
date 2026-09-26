const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

const envPath = path.resolve(__dirname, "..", ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach(line => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
});

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

async function populateStage1() {
  const tourneyId = "873e990b-e80c-4285-bc57-a3fdf92fc047";
  const stage1Id = "3596bef3-8960-4ec1-b57e-b2b3696617f1";
  const groupAId = "b2853958-35f6-41ca-a288-e9b6260266b1";
  const groupBId = "d2335a9e-b977-4af7-baa6-ea162e459e02";

  // Fetch 32 verified teams
  const { data: teams } = await supabase
    .from("tournament_teams")
    .select("id, room_slot")
    .eq("tournament_id", tourneyId)
    .eq("payment_status", "verified")
    .order("room_slot", { ascending: true, nullsFirst: false });

  console.log(`Found ${teams.length} teams.`);

  // Clear existing
  await supabase.from("stage_group_teams").delete().in("stage_group_id", [groupAId, groupBId]);

  const rows = [];
  teams.forEach((t, idx) => {
    const targetGroup = idx < 16 ? groupAId : groupBId;
    rows.push({
      stage_group_id: targetGroup,
      team_id: t.id,
      seed: idx + 1,
      is_bye: false,
      is_qualified: null,
      total_points: 0,
      total_kills: 0
    });
  });

  const { data: inserted, error } = await supabase.from("stage_group_teams").insert(rows).select();
  console.log("Inserted stage_group_teams:", inserted?.length, "Error:", error);
}

populateStage1();
