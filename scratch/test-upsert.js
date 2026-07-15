const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

const matchId = "ed2de914-a1a8-419e-8932-b215b41e709d";

async function main() {
  console.log("Supabase URL:", supabaseUrl);
  
  // Get a player to test
  const { data: players, error: pErr } = await supabase
    .from('tournament_players')
    .select('id, player_name, tournament_team_id')
    .limit(2);
    
  if (pErr) {
    console.error("Fetch players error:", pErr);
    return;
  }
  
  console.log("Sample players:", players);
  if (players.length === 0) {
    console.log("No players found");
    return;
  }
  
  const testInsert = players.map(p => ({
    match_id: matchId,
    team_id: p.tournament_team_id,
    player_id: p.id,
    kills: 2
  }));
  
  console.log("Attempting upsert of:", testInsert);
  const { data, error } = await supabase
    .from('match_player_results')
    .upsert(testInsert, { onConflict: "match_id,player_id" });
    
  if (error) {
    console.error("Upsert failed! Error details:");
    console.error(error);
  } else {
    console.log("Upsert succeeded!", data);
  }
}

main().catch(console.error);
