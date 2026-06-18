const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function seedPlayers() {
  const { data: teams, error: teamsError } = await supabase
    .from('tournament_teams')
    .select('id, team_name');

  if (teamsError) {
    console.error('Failed to fetch teams:', teamsError);
    return;
  }

  for (const team of teams) {
    const { data: existingPlayers } = await supabase
      .from('tournament_players')
      .select('id')
      .eq('tournament_team_id', team.id);

    if (existingPlayers && existingPlayers.length === 0) {
      console.log(`Seeding 4 players for team ${team.team_name}...`);
      const players = [];
      for (let i = 1; i <= 4; i++) {
        players.push({
          tournament_team_id: team.id,
          player_name: `${team.team_name.substring(0, 3).toUpperCase()} | Player${i}`,
          is_substitute: false
        });
      }
      
      const { error: insertError } = await supabase
        .from('tournament_players')
        .insert(players);
        
      if (insertError) {
        console.error(`Failed to seed players for ${team.team_name}:`, insertError);
      }
    }
  }
  
  console.log('Seeding players complete!');
}

seedPlayers();
