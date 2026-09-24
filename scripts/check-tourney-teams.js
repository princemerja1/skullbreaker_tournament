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

async function checkTournamentTeams() {
  const tourneyId = "873e990b-e80c-4285-bc57-a3fdf92fc047";
  const { data: teams, error } = await supabase
    .from("tournament_teams")
    .select("id, team_name, payment_status, is_disqualified")
    .eq("tournament_id", tourneyId);

  console.log(`Tournament teams for ${tourneyId}: count =`, teams?.length);
  const verified = teams?.filter(t => t.payment_status === "verified");
  console.log("Verified count =", verified?.length);
  if (verified && verified.length > 0) {
    console.log("Sample verified team:", verified[0]);
  }
}

checkTournamentTeams();
