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

async function inspectGroups() {
  const { data: stages } = await supabase.from("tournament_stages").select("id, stage_order, stage_name, tournament_id");
  console.log("Stages:", stages);

  const { data: groups } = await supabase.from("stage_groups").select("id, stage_id, group_name");
  console.log("Groups:", groups);

  const { data: sgt, count } = await supabase.from("stage_group_teams").select("id, stage_group_id, team_id", { count: "exact" });
  console.log("Total stage_group_teams rows:", sgt?.length);

  const { data: verifiedTeams } = await supabase.from("tournament_teams").select("id, team_name, payment_status").eq("payment_status", "verified");
  console.log("Total verified teams in DB:", verifiedTeams?.length);
}

inspectGroups();
