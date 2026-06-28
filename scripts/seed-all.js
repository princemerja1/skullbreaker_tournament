const { createClient } = require("@supabase/supabase-js");
const fs = require("fs");
const path = require("path");

// Load env variables
const envPath = path.resolve(__dirname, "..", ".env.local");
if (!fs.existsSync(envPath)) {
  console.error("Missing .env.local file in project root");
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, "utf-8");
const env = {};
envContent.split("\n").forEach(line => {
  const [key, ...values] = line.split("=");
  if (key && values.length > 0) {
    env[key.trim()] = values.join("=").trim().replace(/['"]/g, "");
  }
});

const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"];
const supabaseKey = env["SUPABASE_SERVICE_ROLE_KEY"];

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase URL or Service Role Key in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log("Starting clean Supabase database seeding...");

  // Helper UUID namespace to clear tables securely
  const dummyUuid = "00000000-0000-0000-0000-000000000000";

  // 1. Clear old data to prevent foreign key errors and duplicates
  console.log("Cleaning existing database tables...");
  await supabase.from("tournament_players").delete().neq("id", dummyUuid);
  await supabase.from("tournament_teams").delete().neq("id", dummyUuid);
  await supabase.from("tournament_matches").delete().neq("id", dummyUuid);
  await supabase.from("tournaments").delete().neq("id", dummyUuid);
  await supabase.from("sponsors").delete().neq("id", dummyUuid);
  await supabase.from("content").delete().neq("id", dummyUuid);
  await supabase.from("org_players").delete().neq("id", dummyUuid);
  await supabase.from("org_teams").delete().neq("id", dummyUuid);

  // 2. Insert default Tournaments
  console.log("Inserting Tournaments...");
  const tournaments = [
    {
      slug: "sb-c1",
      name: "SkullBreaker Championship S1",
      game: "BGMI",
      format: "points",
      registration_prefix: "S1-BGMI",
      status: "registration",
      entry_fee: 100,
      prize_pool: "₹50,000",
      max_teams: 16,
      start_date: new Date(Date.now() + 86400000 * 7).toISOString(),
      banner_url: "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=1000",
      description: "Welcome to the first season of SkullBreaker Championship. Registration is open to all squads! Compete for the massive ₹50,000 prize pool and showcase your skills."
    },
    {
      slug: "sb-v1",
      name: "SkullBreaker Valorant Cup",
      game: "Valorant",
      format: "knockout",
      registration_prefix: "V1-VALO",
      status: "ongoing",
      entry_fee: 0,
      prize_pool: "₹25,000",
      max_teams: 8,
      start_date: new Date(Date.now() - 86400000 * 2).toISOString(),
      banner_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1000",
      description: "The ongoing 5v5 tactical knockout cup for Valorant. May the best utility and headshots claim the throne."
    }
  ];

  const { data: createdTournaments, error: tErr } = await supabase
    .from("tournaments")
    .insert(tournaments)
    .select();

  if (tErr) {
    console.error("Error seeding tournaments:", tErr);
    process.exit(1);
  }
  console.log(`Seeded ${createdTournaments.length} tournaments successfully.`);

  const bgmiTournament = createdTournaments.find(t => t.slug === "sb-c1");

  // 3. Insert Sponsors
  console.log("Inserting Sponsors...");
  const sponsors = [
    { name: "Intel Gaming", logo_url: "https://upload.wikimedia.org/wikipedia/commons/c/c9/Intel-logo.svg", website_url: "https://intel.com", tier: "title" },
    { name: "Red Bull Esports", logo_url: "https://upload.wikimedia.org/wikipedia/en/f/f5/Red_Bull_Energy_Drink_logo.svg", website_url: "https://redbull.com", tier: "partner" }
  ];
  const { error: spErr } = await supabase.from("sponsors").insert(sponsors);
  if (spErr) console.error("Error seeding sponsors:", spErr);

  // 4. Insert News & Content
  console.log("Inserting News articles...");
  const news = [
    {
      type: "news",
      title: "SkullBreaker Championship S1 Registrations Are Open!",
      slug: "sb-c1-registration-announcement",
      content: "Skullbreaker Esports proudly presents the first season of Championship S1. Registrations have officially opened on the portal. Bring your squads, pay the entry fee, and register today. Matches will stream live on YouTube.",
      thumbnail_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80",
      author: "SB Admin AI",
      published_at: new Date().toISOString()
    },
    {
      type: "news",
      title: "Meet the Creators Joining SkullBreaker Esports",
      slug: "meet-the-creators-announcement",
      content: "We are thrilled to announce our partnerships with top creators in the country. From BGMI analysts to Valorant marksmen, stay tuned for upcoming streaming schedules and community tournaments.",
      thumbnail_url: "https://images.unsplash.com/photo-1553481187-be93c21490a9?auto=format&fit=crop&q=80",
      author: "SB Admin AI",
      published_at: new Date().toISOString()
    }
  ];
  const { error: nErr } = await supabase.from("content").insert(news);
  if (nErr) console.error("Error seeding news:", nErr);

  // 5. Insert Org Teams & Players (For Roster display)
  console.log("Inserting Roster Teams & Players...");
  const { data: orgTeam, error: otErr } = await supabase
    .from("org_teams")
    .insert({ name: "SkullBreaker BGMI", game: "BGMI", description: "Our flagship BGMI competitive roster." })
    .select()
    .single();

  if (otErr) {
    console.error("Error seeding org teams:", otErr);
  } else if (orgTeam) {
    const orgPlayers = [
      { team_id: orgTeam.id, ign: "SB_PRINCE", real_name: "Prince Merja", role: "IGL / Captain" },
      { team_id: orgTeam.id, ign: "SB_SLAYER", real_name: "Amit Sharma", role: "Assaulter" },
      { team_id: orgTeam.id, ign: "SB_VIPER", real_name: "Yash Soni", role: "Support" }
    ];
    const { error: opErr } = await supabase.from("org_players").insert(orgPlayers);
    if (opErr) console.error("Error seeding org players:", opErr);
  }

  // 6. Seed Teams & Players for S1 Tournament
  if (bgmiTournament) {
    console.log("Seeding registered teams for S1 Tournament...");
    const teamNames = [
      "Alpha Strike", "Bravo Six", "Charlie Co", "Delta Force",
      "Echo Squad", "Foxtrot Elite", "Golf Ghosts", "Hotel Hunters",
      "India Insurgents", "Juliet Juggernauts", "Kilo Kings", "Lima Legends",
      "Mike Mavericks", "November Ninjas", "Oscar Outlaws", "Papa Phantoms"
    ];

    for (let i = 0; i < teamNames.length; i++) {
      const name = teamNames[i];
      const { data: team, error: teamErr } = await supabase
        .from("tournament_teams")
        .insert({
          tournament_id: bgmiTournament.id,
          registration_id: `REG-S1-${100 + i}`,
          team_name: name,
          logo_url: "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=100",
          captain_name: `${name} Captain`,
          whatsapp: "+919724768500",
          payment_status: "verified",
          transaction_id: `TXN${Date.now()}${i}`,
          payment_screenshot_url: ""
        })
        .select()
        .single();

      if (teamErr) {
        console.error(`Error inserting team ${name}:`, teamErr.message);
        continue;
      }

      // Add 4 players per team
      const players = [
        { player_name: `${name} Player 1`, is_substitute: false },
        { player_name: `${name} Player 2`, is_substitute: false },
        { player_name: `${name} Player 3`, is_substitute: false },
        { player_name: `${name} Player 4`, is_substitute: false }
      ];

      const playersToInsert = players.map(p => ({
        tournament_team_id: team.id,
        ...p
      }));

      const { error: plErr } = await supabase.from("tournament_players").insert(playersToInsert);
      if (plErr) console.error(`Error seeding players for team ${name}:`, plErr.message);
    }
  }

  console.log("Seeding completed successfully!");
}

main().catch(err => {
  console.error("Database seed crashed:", err);
  process.exit(1);
});
