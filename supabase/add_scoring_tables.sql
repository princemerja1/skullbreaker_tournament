-- 1. Add Point System to Tournaments
ALTER TABLE public.tournaments 
ADD COLUMN IF NOT EXISTS point_system JSONB DEFAULT '{
  "kill_points": 1, 
  "placement": {
    "1": 15, "2": 12, "3": 10, "4": 8, "5": 6, "6": 4, 
    "7": 2, "8": 1, "9": 1, "10": 1, "11": 1, "12": 1
  }
}'::jsonb;

-- 2. Create Match Player Results Table
CREATE TABLE IF NOT EXISTS public.match_player_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    match_id UUID REFERENCES public.tournament_matches(id) ON DELETE CASCADE,
    team_id UUID REFERENCES public.tournament_teams(id) ON DELETE CASCADE,
    player_id UUID REFERENCES public.tournament_players(id) ON DELETE CASCADE,
    kills INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(match_id, player_id)
);

-- 3. RLS for Match Player Results
ALTER TABLE public.match_player_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read match player results" ON public.match_player_results
    FOR SELECT USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_match_player_results_match_id ON public.match_player_results(match_id);
CREATE INDEX IF NOT EXISTS idx_match_player_results_team_id ON public.match_player_results(team_id);
CREATE INDEX IF NOT EXISTS idx_match_player_results_player_id ON public.match_player_results(player_id);
