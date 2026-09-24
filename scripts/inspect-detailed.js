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

async function checkDetailed() {
  const tourneyId = "873e990b-e80c-4285-bc57-a3fdf92fc047";
  const { data: stages, error } = await supabase
    .from("tournament_stages")
    .select(`
      id,
      stage_order,
      stage_name,
      status,
      stage_groups (
        id,
        group_name,
        stage_group_teams (
          id,
          team_id,
          seed,
          is_bye,
          is_qualified,
          tournament_teams (
            id,
            team_name
          )
        )
      )
    `)
    .eq("tournament_id", tourneyId)
    .order("stage_order", { ascending: true });

  console.log("Error:", error);
  console.log("Stages retrieved:", stages?.length);
  stages?.forEach(s => {
    console.log(`\nStage ${s.stage_order} (${s.stage_name}, id: ${s.id}, status: ${s.status}):`);
    s.stage_groups?.forEach(g => {
      console.log(`  Group: ${g.group_name} (id: ${g.id}), Teams count: ${g.stage_group_teams?.length}`);
      if (g.stage_group_teams?.length > 0) {
        console.log(`    Sample teams:`, g.stage_group_teams.slice(0, 3).map(t => `${t.tournament_teams?.team_name} (team_id: ${t.team_id})`));
      }
    });
  });
}

checkDetailed();
