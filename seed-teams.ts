import { createClient } from "@supabase/supabase-js";
import fs from 'fs';
import path from 'path';

// Load environment variables manually
const envPath = path.resolve(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const env: Record<string, string> = {};
envContent.split('\n').forEach(line => {
  const [key, ...values] = line.split('=');
  if (key && values.length > 0) {
    env[key.trim()] = values.join('=').trim().replace(/['"]/g, '');
  }
});

const supabaseUrl = env['NEXT_PUBLIC_SUPABASE_URL'];
const supabaseKey = env['SUPABASE_SERVICE_ROLE_KEY'];

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  // Get tournament
  const { data: t } = await supabase.from('tournaments').select('id').eq('slug', 'sb-c1').single();
  
  if (!t) {
    console.error("Could not find tournament sb-c1");
    process.exit(1);
  }

  const tournamentId = t.id;

  // Insert 16 dummy teams
  const teamNames = [
    "Alpha Strike", "Bravo Six", "Charlie Co", "Delta Force",
    "Echo Squad", "Foxtrot Elite", "Golf Ghosts", "Hotel Hunters",
    "India Insurgents", "Juliet Juggernauts", "Kilo Kings", "Lima Legends",
    "Mike Mavericks", "November Ninjas", "Oscar Outlaws", "Papa Phantoms"
  ];

  for (const name of teamNames) {
    const { data: team, error: teamErr } = await supabase
      .from('tournament_teams')
      .insert({
        tournament_id: tournamentId,
        team_name: name,
        registration_id: 'REG-' + Math.random().toString(36).substring(7),
        captain_name: name + " Cap",
        whatsapp: "1234567890",
        payment_status: 'verified',
        logo_url: ""
      })
      .select('id')
      .single();
      
    if (teamErr) {
      console.error("Error inserting team:", name, teamErr);
      continue;
    }

    const players = [
      { ign: name.substring(0,3) + "_Lead", in_game_id: "123" },
      { ign: name.substring(0,3) + "_Frag1", in_game_id: "456" },
      { ign: name.substring(0,3) + "_Frag2", in_game_id: "789" },
      { ign: name.substring(0,3) + "_Sup", in_game_id: "012" }
    ];

    for (const p of players) {
      await supabase.from('tournament_players').insert({
        tournament_id: tournamentId,
        team_id: team.id,
        ign: p.ign,
        in_game_id: p.in_game_id,
        role: 'Player'
      });
    }
  }

  console.log("Successfully inserted 16 dummy teams and players!");
}

main();
