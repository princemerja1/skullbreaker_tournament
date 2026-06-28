-- SkullBreaker Esports V2 Schema
-- Clean install for new Supabase Project

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. AUTH & ROLES
-- ==========================================
CREATE TABLE admin_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'tournament_admin', 'content_manager')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_admin_roles_user_id ON admin_roles(user_id);

-- ==========================================
-- 2. BRAND & ORGANIZATION
-- ==========================================
CREATE TABLE org_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  game TEXT NOT NULL,
  description TEXT,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE org_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID REFERENCES org_teams(id) ON DELETE SET NULL,
  ign TEXT NOT NULL,
  real_name TEXT,
  role TEXT,
  social_links JSONB DEFAULT '{}'::jsonb,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sponsors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  website_url TEXT,
  tier TEXT DEFAULT 'partner',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE content (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('video', 'blog', 'news')),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  content TEXT,
  thumbnail_url TEXT,
  author TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'read', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE careers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  department TEXT,
  location TEXT,
  description TEXT,
  is_open BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. TOURNAMENT ECOSYSTEM
-- ==========================================
CREATE TABLE tournaments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  game TEXT NOT NULL DEFAULT 'bgmi', -- e.g., 'bgmi', 'valorant'
  format TEXT NOT NULL DEFAULT 'points' CHECK (format IN ('points', 'knockout')),
  registration_prefix TEXT NOT NULL DEFAULT 'TRN', -- e.g., 'S8UL-VALO'
  registration_seq INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'registration', 'ongoing', 'completed')),
  entry_fee INTEGER NOT NULL DEFAULT 0,
  prize_pool TEXT,
  max_teams INTEGER NOT NULL,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  banner_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Registration specific table per tournament
CREATE TABLE tournament_teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  registration_id TEXT UNIQUE NOT NULL,
  user_id UUID, -- Optional linkage to auth.users if users can register
  team_name TEXT NOT NULL,
  logo_url TEXT NOT NULL,
  captain_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'rejected')),
  transaction_id TEXT UNIQUE,
  payment_screenshot_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tournament_id, team_name)
);

CREATE TABLE tournament_players (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_team_id UUID NOT NULL REFERENCES tournament_teams(id) ON DELETE CASCADE,
  player_name TEXT NOT NULL,
  is_substitute BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tournament_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round_name TEXT NOT NULL, -- e.g., 'Quarter Finals', 'Round 1'
  map_name TEXT NOT NULL,
  scheduled_time TIMESTAMPTZ,
  room_id TEXT,
  room_pass TEXT,
  next_match_id UUID REFERENCES tournament_matches(id), -- For knockout bracket progression
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE match_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES tournament_matches(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES tournament_teams(id) ON DELETE CASCADE,
  kills INTEGER NOT NULL DEFAULT 0, -- Used for BR / Points format
  placement INTEGER NOT NULL DEFAULT 0, -- Used for BR / Points format
  points INTEGER NOT NULL DEFAULT 0, -- Used for BR / Points format
  score INTEGER NOT NULL DEFAULT 0, -- Used for Knockout format (e.g. round wins)
  is_winner BOOLEAN NOT NULL DEFAULT FALSE, -- Used for Knockout format progression
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(match_id, team_id)
);

-- Pending Registrations (Pre-payment holding - optional for FamPay flow, but kept for structure)
CREATE TABLE pending_registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tournament_id UUID REFERENCES tournaments(id) ON DELETE CASCADE,
  transaction_id TEXT UNIQUE,
  team_name TEXT NOT NULL,
  payload JSONB NOT NULL,
  logo_url TEXT NOT NULL,
  payment_screenshot_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 minutes')
);

-- Function to generate a dynamic registration ID per tournament
CREATE OR REPLACE FUNCTION generate_tournament_reg_id(t_id UUID)
RETURNS TEXT AS $$
DECLARE
  t_prefix TEXT;
  t_seq INTEGER;
BEGIN
  -- Lock the tournament row and increment sequence
  UPDATE tournaments 
  SET registration_seq = registration_seq + 1 
  WHERE id = t_id 
  RETURNING registration_prefix, registration_seq INTO t_prefix, t_seq;

  -- Return formatted string (e.g., "S8UL-VALO-001")
  RETURN t_prefix || '-' || LPAD(t_seq::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- 4. ROW LEVEL SECURITY
-- ==========================================
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE content ENABLE ROW LEVEL SECURITY;
ALTER TABLE careers ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_registrations ENABLE ROW LEVEL SECURITY;

-- Allow public read access to brand tables
CREATE POLICY "Public read org_teams" ON org_teams FOR SELECT USING (true);
CREATE POLICY "Public read org_players" ON org_players FOR SELECT USING (true);
CREATE POLICY "Public read sponsors" ON sponsors FOR SELECT USING (true);
CREATE POLICY "Public read content" ON content FOR SELECT USING (true);
CREATE POLICY "Public read careers" ON careers FOR SELECT USING (true);

-- Allow public read access to active tournaments and matches
CREATE POLICY "Public read tournaments" ON tournaments FOR SELECT USING (true);
CREATE POLICY "Public read paid teams" ON tournament_teams FOR SELECT USING (payment_status = 'verified');
CREATE POLICY "Public read tournament_players" ON tournament_players FOR SELECT USING (true);
CREATE POLICY "Public read matches" ON tournament_matches FOR SELECT USING (true);
CREATE POLICY "Public read match_results" ON match_results FOR SELECT USING (true);

-- No public write policies; all writes handled by Next.js Server Actions with Supabase Service Role Key
-- or by authenticated Admin users.
- -   1 .   A d d   P o i n t   S y s t e m   t o   T o u r n a m e n t s  
 A L T E R   T A B L E   p u b l i c . t o u r n a m e n t s    
 A D D   C O L U M N   I F   N O T   E X I S T S   p o i n t _ s y s t e m   J S O N B   D E F A U L T   ' {  
     " k i l l _ p o i n t s " :   1 ,    
     " p l a c e m e n t " :   {  
         " 1 " :   1 5 ,   " 2 " :   1 2 ,   " 3 " :   1 0 ,   " 4 " :   8 ,   " 5 " :   6 ,   " 6 " :   4 ,    
         " 7 " :   2 ,   " 8 " :   1 ,   " 9 " :   1 ,   " 1 0 " :   1 ,   " 1 1 " :   1 ,   " 1 2 " :   1  
     }  
 } ' : : j s o n b ;  
  
 - -   2 .   C r e a t e   M a t c h   P l a y e r   R e s u l t s   T a b l e  
 C R E A T E   T A B L E   I F   N O T   E X I S T S   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s   (  
         i d   U U I D   D E F A U L T   g e n _ r a n d o m _ u u i d ( )   P R I M A R Y   K E Y ,  
         m a t c h _ i d   U U I D   R E F E R E N C E S   p u b l i c . t o u r n a m e n t _ m a t c h e s ( i d )   O N   D E L E T E   C A S C A D E ,  
         t e a m _ i d   U U I D   R E F E R E N C E S   p u b l i c . t o u r n a m e n t _ t e a m s ( i d )   O N   D E L E T E   C A S C A D E ,  
         p l a y e r _ i d   U U I D   R E F E R E N C E S   p u b l i c . t o u r n a m e n t _ p l a y e r s ( i d )   O N   D E L E T E   C A S C A D E ,  
         k i l l s   I N T E G E R   D E F A U L T   0 ,  
         c r e a t e d _ a t   T I M E S T A M P   W I T H   T I M E   Z O N E   D E F A U L T   t i m e z o n e ( ' u t c ' : : t e x t ,   n o w ( ) )   N O T   N U L L ,  
         U N I Q U E ( m a t c h _ i d ,   p l a y e r _ i d )  
 ) ;  
  
 - -   3 .   R L S   f o r   M a t c h   P l a y e r   R e s u l t s  
 A L T E R   T A B L E   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s   E N A B L E   R O W   L E V E L   S E C U R I T Y ;  
  
 C R E A T E   P O L I C Y   " P u b l i c   r e a d   m a t c h   p l a y e r   r e s u l t s "   O N   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s  
         F O R   S E L E C T   U S I N G   ( t r u e ) ;  
  
 - -   I n d e x e s   f o r   p e r f o r m a n c e  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ m a t c h _ p l a y e r _ r e s u l t s _ m a t c h _ i d   O N   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s ( m a t c h _ i d ) ;  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ m a t c h _ p l a y e r _ r e s u l t s _ t e a m _ i d   O N   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s ( t e a m _ i d ) ;  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ m a t c h _ p l a y e r _ r e s u l t s _ p l a y e r _ i d   O N   p u b l i c . m a t c h _ p l a y e r _ r e s u l t s ( p l a y e r _ i d ) ;  
 - -   A d d   r o o m _ s l o t   t o   t o u r n a m e n t _ t e a m s  
 A L T E R   T A B L E   p u b l i c . t o u r n a m e n t _ t e a m s   A D D   C O L U M N   I F   N O T   E X I S T S   r o o m _ s l o t   I N T E G E R ;  
 