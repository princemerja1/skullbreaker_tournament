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

async function check() {
  const { data: tournaments, error: tErr } = await supabase.from("tournaments").select("id, name, slug, format, registration_type").limit(5);
  console.log("SAMPLE TOURNAMENTS:", tournaments);
  if (tErr) console.error("Error:", tErr);

  const { data: stages, error: sErr } = await supabase.from("tournament_stages").select("*");
  console.log("ALL STAGES:", stages);
  if (sErr) console.error("Stage error:", sErr);
}

check();
