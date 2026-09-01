-- Org Prepaid Business Model & Wallets Migration

CREATE TABLE IF NOT EXISTS public.org_wallets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE UNIQUE,
  tournament_credits int NOT NULL DEFAULT 1,
  total_credits_purchased int NOT NULL DEFAULT 1,
  total_credits_used int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_wallets_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.org_credit_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('topup', 'tournament_create', 'tournament_refund', 'admin_grant', 'admin_deduct')),
  credits_delta int NOT NULL,
  amount_inr numeric(10,2) DEFAULT 0.00,
  plan_id text,
  payment_utr text,
  payment_screenshot_url text,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'rejected')),
  notes text,
  tournament_id uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  performed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_credit_transactions_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.prepaid_plans (
  id text NOT NULL PRIMARY KEY,
  name text NOT NULL,
  price_inr numeric(10,2) NOT NULL,
  tournament_credits int NOT NULL,
  max_teams_per_tournament int NOT NULL DEFAULT 100,
  badge_text text,
  features jsonb DEFAULT '{
    "obs_overlays": false,
    "custom_branding": true,
    "live_streaming": true,
    "ban_system": true
  }'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0
);

-- Seed default plans
INSERT INTO public.prepaid_plans (id, name, price_inr, tournament_credits, max_teams_per_tournament, badge_text, features, sort_order)
VALUES
  ('starter_pack', 'Starter Pass', 999.00, 2, 64, 'Community', '{"obs_overlays": false, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 1),
  ('pro_pack', 'Pro Series Pack', 2199.00, 5, 128, 'Most Popular', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 2),
  ('elite_pack', 'Elite League Pass', 3999.00, 10, 256, 'Best Value', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true}'::jsonb, 3),
  ('custom_pack', 'Custom Enterprise', 0.00, 0, 500, 'Enterprise', '{"obs_overlays": true, "custom_branding": true, "live_streaming": true, "ban_system": true, "custom_domain": true}'::jsonb, 4)
ON CONFLICT (id) DO NOTHING;

-- Initialize wallets for existing orgs
INSERT INTO public.org_wallets (org_id, tournament_credits, total_credits_purchased)
SELECT id, 1, 1 FROM public.organizations
ON CONFLICT (org_id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.org_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prepaid_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read prepaid plans" ON public.prepaid_plans FOR SELECT USING (true);
CREATE POLICY "Org members can read wallet" ON public.org_wallets FOR SELECT USING (true);
CREATE POLICY "Org members can read transactions" ON public.org_credit_transactions FOR SELECT USING (true);
