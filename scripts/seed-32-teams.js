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

const TOURNAMENT_ID = "873e990b-e80c-4285-bc57-a3fdf92fc047";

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

async function seed() {
  console.log(`Starting seed of 32 teams for tournament ID: ${TOURNAMENT_ID}...`);

  // Fetch stages
  const { data: stages, error: sErr } = await supabase
    .from("tournament_stages")
    .select("id, stage_order, stage_name, qualify_count, teams_per_group")
    .eq("tournament_id", TOURNAMENT_ID)
    .order("stage_order", { ascending: true });

  if (sErr || !stages || stages.length === 0) {
    console.error("Could not find stages:", sErr);
    return;
  }

  console.log(`Found ${stages.length} stages:`, stages.map(s => `Stage ${s.stage_order} (ID: ${s.id})`));
  const stage1 = stages[0];

  // 1. Insert 32 tournament_teams
  const insertedTeams = [];
  for (let i = 0; i < 32; i++) {
    const name = TEAM_NAMES[i];
    const regId = `TEST-${(i + 1).toString().padStart(4, "0")}`;
    const logo = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`;

    const { data: team, error: tErr } = await supabase
      .from("tournament_teams")
      .insert({
        tournament_id: TOURNAMENT_ID,
        registration_id: regId,
        team_name: name,
        logo_url: logo,
        captain_name: `Captain ${name.split(" ")[0]}`,
        whatsapp: `+9198765432${(i + 1).toString().padStart(2, "0")}`,
        payment_status: "verified",
        room_slot: null
      })
      .select()
      .single();

    if (tErr) {
      console.error(`Failed to insert team ${name}:`, tErr.message);
      // If it already exists, let's fetch it
      const { data: existing } = await supabase
        .from("tournament_teams")
        .select()
        .eq("tournament_id", TOURNAMENT_ID)
        .eq("team_name", name)
        .single();
      if (existing) insertedTeams.push(existing);
    } else {
      insertedTeams.push(team);

      // Add 4 players
      const playerInserts = [1, 2, 3, 4].map(pNum => ({
        tournament_team_id: team.id,
        player_name: `${name} Player ${pNum}`,
        is_substitute: false
      }));
      await supabase.from("tournament_players").insert(playerInserts);
    }
  }

  console.log(`Successfully verified/inserted ${insertedTeams.length} teams.`);

  // 2. Ensure Groups exist for Stage 1 (Group A & Group B for 32 teams)
  let { data: groups } = await supabase
    .from("stage_groups")
    .select("id, group_name, group_order")
    .eq("stage_id", stage1.id)
    .order("group_order", { ascending: true });

  if (!groups || groups.length === 0) {
    console.log("Creating Group A and Group B for Stage 1...");
    const { data: newGroups, error: gErr } = await supabase
      .from("stage_groups")
      .insert([
        { stage_id: stage1.id, group_name: "Group A", group_order: 1 },
        { stage_id: stage1.id, group_name: "Group B", group_order: 2 }
      ])
      .select();
    if (gErr) {
      console.error("Error creating groups:", gErr);
      return;
    }
    groups = newGroups;
  }

  console.log(`Groups in Stage 1:`, groups.map(g => `${g.group_name} (${g.id})`));

  // 3. Clear existing stage_group_teams for these groups
  const groupIds = groups.map(g => g.id);
  await supabase.from("stage_group_teams").delete().in("stage_group_id", groupIds);

  // 4. Distribute 16 teams to Group A, 16 teams to Group B
  const groupAssignments = [];
  insertedTeams.slice(0, 32).forEach((tm, idx) => {
    // 0..15 -> Group A, 16..31 -> Group B
    const targetGroup = idx < 16 ? groups[0] : groups[1];
    groupAssignments.push({
      stage_group_id: targetGroup.id,
      team_id: tm.id,
      seed: (idx % 16) + 1,
      is_qualified: false
    });
  });

  const { error: assignErr } = await supabase
    .from("stage_group_teams")
    .insert(groupAssignments);

  if (assignErr) {
    console.error("Error assigning teams to groups:", assignErr);
  } else {
    console.log(`Successfully distributed ${groupAssignments.length} teams evenly into Group A (16) and Group B (16)!`);
  }

  console.log("ALL DONE! Tournament is ready with 32 teams partitioned across Stage 1 groups.");
}

seed().catch(console.error);
