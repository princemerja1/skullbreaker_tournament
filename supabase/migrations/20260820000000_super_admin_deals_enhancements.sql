-- Super Admin Deals & Organization Enhancements Migration

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS deal_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS commission_rate numeric(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS billing_cycle text DEFAULT 'free' CHECK (billing_cycle IN ('free', 'monthly', 'annual', 'rev_share', 'custom')),
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

-- Ensure standard features format
UPDATE public.organizations
SET features = jsonb_build_object(
  'obs_overlays', COALESCE((features->>'obs_overlays')::boolean, false),
  'custom_branding', COALESCE((features->>'custom_branding')::boolean, true),
  'live_streaming', COALESCE((features->>'live_streaming')::boolean, true),
  'ban_system', COALESCE((features->>'ban_system')::boolean, true),
  'custom_domain', COALESCE((features->>'custom_domain')::boolean, false),
  'max_tournaments', COALESCE((features->>'max_tournaments')::int, 10),
  'max_teams_per_tournament', COALESCE((features->>'max_teams_per_tournament')::int, 100)
)
WHERE features IS NOT NULL;
