const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

const envPath = path.resolve(__dirname, "..", ".env.local");
const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach((line) => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return;
  const idx = trimmed.indexOf("=");
  if (idx !== -1) {
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
});

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
);

const TEAM_NAMES = [
  "Team Soul", "GodLike Esports", "Team XSpark", "Entity Gaming",
  "Blind Esports", "Global Esports", "Reckoning Esports", "Orangutan",
  "Medal Esports", "Team Tamilas", "Team 8Bit", "Gladiators Esports",
  "Revenant Esports", "Marcos Gaming", "Numen Gaming", "Big Brother Esports",
  "Team Insane", "Team Psyche", "Autobotz Esports", "Genesis Esports",
  "Velocity Gaming", "Enigma Gaming", "Hydra Official", "FS Esports",
  "Midwave Esports", "Gujarat Tigers", "Dragon Esports", "Team Mayhem",
  "Redx Gaming", "Nexus Esports", "Vicious Esports", "Apex Assassins"
];

async function main() {
  console.log("Looking for existing 'testaf-admin' or 'test2-admin'...");

  // 1. Delete testaf-admin if exists
  const { data: oldTourneys } = await supabase
    .from("tournaments")
    .select("id, name, slug")
    .in("slug", ["testaf-admin", "test2-admin"]);

  if (oldTourneys && oldTourneys.length > 0) {
    for (const t of oldTourneys) {
      console.log(`Cleaning up old tournament: ${t.name} (${t.slug}, id: ${t.id})...`);
      // Delete cascade handled or clean manually
      await supabase.from("match_results").delete().eq("tournament_id", t.id);
      await supabase.from("tournament_matches").delete().eq("tournament_id", t.id);
      await supabase.from("stage_group_teams").delete().in(
        "stage_group_id",
        (await supabase.from("stage_groups").select("id").in(
          "stage_id",
          (await supabase.from("tournament_stages").select("id").eq("tournament_id", t.id)).data?.map(s => s.id) || []
        )).data?.map(g => g.id) || []
      );
      await supabase.from("stage_groups").delete().in(
        "stage_id",
        (await supabase.from("tournament_stages").select("id").eq("tournament_id", t.id)).data?.map(s => s.id) || []
      );
      await supabase.from("tournament_stages").delete().eq("tournament_id", t.id);
      await supabase.from("tournament_players").delete().in(
        "tournament_team_id",
        (await supabase.from("tournament_teams").select("id").eq("tournament_id", t.id)).data?.map(tm => tm.id) || []
      );
      await supabase.from("tournament_teams").delete().eq("tournament_id", t.id);
      const { error: delErr } = await supabase.from("tournaments").delete().eq("id", t.id);
      if (delErr) {
        console.error("Error deleting tournament:", delErr);
      } else {
        console.log(`Deleted tournament ${t.slug} successfully.`);
      }
    }
  }

  // 2. Create new "test2-admin" tournament
  console.log("Creating new tournament 'test2-admin'...");
  const { data: newTourney, error: createErr } = await supabase
    .from("tournaments")
    .insert({
      name: "SkullBreaker Qualifier: test2-admin",
      slug: "test2-admin",
      game: "BGMI",
      status: "registration",
      format: "points",
      max_teams: 32,
      entry_fee: 0,
      prize_pool: 10000,
      is_multi_stage: true,
      registration_type: "finite",
      registration_seq: 32,
      banner_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1600&q=80",
      description: "Qualifier tournament testing suite with 32 registered teams.",
    })
    .select()
    .single();

  if (createErr || !newTourney) {
    console.error("Failed to create tournament:", createErr);
    process.exit(1);
  }

  console.log("Tournament created successfully:", newTourney.id, newTourney.name);

  // 3. Register 32 verified teams (ONLY registered, NO stages or matches, room_slot: null)
  console.log("Registering 32 verified teams with room_slot = null...");
  const teamsToInsert = [];
  for (let i = 0; i < 32; i++) {
    const teamName = TEAM_NAMES[i] || `Team ${i + 1}`;
    const regSeq = (i + 1).toString().padStart(4, "0");
    const regId = `TEST2-${regSeq}`;

    teamsToInsert.push({
      tournament_id: newTourney.id,
      registration_id: regId,
      team_name: teamName,
      captain_name: `Captain ${teamName.split(" ")[0]}`,
      whatsapp: `9198765${(43210 + i).toString().slice(0, 5)}`,
      payment_status: "verified",
      room_slot: null, // As requested: qualifier slots are assigned per group, not upon registration!
      logo_url: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(teamName)}`,
    });
  }

  const { data: insertedTeams, error: teamsErr } = await supabase
    .from("tournament_teams")
    .insert(teamsToInsert)
    .select();

  if (teamsErr || !insertedTeams) {
    console.error("Failed to insert teams:", teamsErr);
    process.exit(1);
  }

  console.log(`Successfully registered ${insertedTeams.length} teams.`);

  // 4. Register 4 players per team
  console.log("Registering 4 players per team...");
  const playersToInsert = [];
  for (const team of insertedTeams) {
    for (let p = 1; p <= 4; p++) {
      playersToInsert.push({
        tournament_team_id: team.id,
        player_name: `${team.team_name.split(" ")[0]}_P${p}`,
        is_substitute: false,
      });
    }
  }

  const { error: playersErr } = await supabase
    .from("tournament_players")
    .insert(playersToInsert);

  if (playersErr) {
    console.error("Warning: Player insertion failed:", playersErr.message);
  } else {
    console.log(`Successfully inserted ${playersToInsert.length} roster players.`);
  }

  console.log("\n==========================================");
  console.log("SUCCESS! Tournament created and ready to test.");
  console.log(`Tournament ID: ${newTourney.id}`);
  console.log(`Tournament Slug: ${newTourney.slug}`);
  console.log(`Admin Qualifier URL: http://localhost:3000/admin/tournaments/${newTourney.id}/qualifier`);
  console.log(`Public Tournament URL: http://localhost:3000/tournaments/${newTourney.slug}`);
  console.log("==========================================\n");
}

main().catch(console.error);
