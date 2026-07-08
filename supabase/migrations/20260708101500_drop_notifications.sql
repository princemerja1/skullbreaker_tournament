-- Drop notifications table
DROP TABLE IF EXISTS public.notifications CASCADE;

-- Ensure the select policy on admin_roles exists
DROP POLICY IF EXISTS "Allow users to read their own admin role" ON public.admin_roles;
CREATE POLICY "Allow users to read their own admin role" ON public.admin_roles
  FOR SELECT USING (auth.uid() = user_id);
