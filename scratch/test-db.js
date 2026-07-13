const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase URL or Key in environment");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log("Fetching tournaments...");
  const { data: tournaments, error: tError } = await supabase
    .from('tournaments')
    .select('id, name, slug, game, point_system');
  
  if (tError) {
    console.error("Tournaments error:", tError);
    return;
  }

  console.log("Tournaments found:", tournaments.length);
  for (const t of tournaments) {
    console.log(`- [${t.id}] ${t.name} (Slug: ${t.slug}, Game: ${t.game})`);
    console.log(`  Point System:`, JSON.stringify(t.point_system));
    
    const { data: matches, error: mError } = await supabase
      .from('tournament_matches')
      .select('id, round_name, map_name, status, scheduled_time, match_day')
      .eq('tournament_id', t.id);

    if (mError) {
      console.error(`  Matches error for ${t.name}:`, mError);
      continue;
    }

    console.log(`  Matches (${matches.length}):`);
    matches.forEach(m => {
      console.log(`    * Match ID: ${m.id}, Round: "${m.round_name}", Map: "${m.map_name}", Status: "${m.status}", Scheduled: "${m.scheduled_time}", Day: ${m.match_day}`);
    });
  }
}

main().catch(console.error);
