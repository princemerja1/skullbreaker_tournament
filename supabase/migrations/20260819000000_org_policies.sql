-- Org Policies Migration

CREATE TABLE IF NOT EXISTS public.org_policies (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  policy_type text NOT NULL CHECK (policy_type IN ('rules', 'anti_cheat', 'terms', 'privacy', 'refund')),
  use_custom boolean NOT NULL DEFAULT false,
  title text,
  content text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id),
  CONSTRAINT org_policies_pkey PRIMARY KEY (id),
  CONSTRAINT org_policies_unique UNIQUE (org_id, policy_type)
);

ALTER TABLE public.org_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read org policies" ON public.org_policies
  FOR SELECT USING (true);

CREATE POLICY "Org admins can manage policies" ON public.org_policies
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.org_admin_roles
      WHERE org_admin_roles.org_id = org_policies.org_id
      AND org_admin_roles.user_id = auth.uid()
    )
  );
