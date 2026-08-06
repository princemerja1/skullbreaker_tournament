-- Multi-Tenant Organizations Schema Migration

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  favicon_url text,
  primary_color text DEFAULT '#ef4444',
  accent_color text DEFAULT '#f97316',
  dark_bg_color text DEFAULT '#09090b',
  banner_url text,
  tagline text,
  contact_email text,
  contact_phone text,
  website_url text,
  payment_upi_id text,
  payment_qr_url text,
  social_links jsonb DEFAULT '{}'::jsonb,
  deal_status text NOT NULL DEFAULT 'pending' CHECK (deal_status IN ('pending', 'active', 'suspended', 'expired')),
  deal_notes text,
  features jsonb DEFAULT '{
    "obs_overlays": false,
    "custom_branding": true,
    "live_streaming": true,
    "ban_system": true,
    "max_tournaments": 10,
    "max_teams_per_tournament": 100
  }'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizations_pkey PRIMARY KEY (id)
);

-- Safely add columns if organizations table already exists
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS payment_upi_id text,
  ADD COLUMN IF NOT EXISTS payment_qr_url text;

CREATE TABLE IF NOT EXISTS public.org_admin_roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  role text NOT NULL DEFAULT 'org_admin' CHECK (role IN ('org_owner', 'org_admin', 'org_moderator')),
  invited_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_admin_roles_pkey PRIMARY KEY (id),
  CONSTRAINT org_admin_roles_unique UNIQUE (org_id, user_id)
);

ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tournaments_org_id ON public.tournaments(org_id);

CREATE TABLE IF NOT EXISTS public.org_audit_log (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT org_audit_log_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS idx_org_audit_log_org_id ON public.org_audit_log(org_id);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_admin_roles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'org_admins_read_own_org') THEN
    CREATE POLICY "org_admins_read_own_org" ON public.organizations
      FOR SELECT USING (
        id IN (SELECT org_id FROM public.org_admin_roles WHERE user_id = auth.uid())
      );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'org_admins_read_own_roles') THEN
    CREATE POLICY "org_admins_read_own_roles" ON public.org_admin_roles
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END $$;
