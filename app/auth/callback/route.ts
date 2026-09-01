import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const { searchParams, origin } = requestUrl
  const code = searchParams.get('code')
  
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // 1. If explicit valid internal next parameter is provided, redirect to it immediately
      if (next && next.startsWith('/') && !next.startsWith('//')) {
        return NextResponse.redirect(`${origin}${next}`)
      }

      // 2. Resolve smart destination based on user roles
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const serviceClient = createServiceClient()
        const [{ data: superAdminRole }, { data: orgRoles }] = await Promise.all([
          serviceClient
            .from("admin_roles")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle(),
          serviceClient
            .from("org_admin_roles")
            .select("org_id, organization:organizations(slug)")
            .eq("user_id", user.id),
        ]);

        // If user is a Super Admin, take them to the central admin panel
        if (superAdminRole) {
          return NextResponse.redirect(`${origin}/admin`);
        }

        // If user is an Org Staff member, take them to their organization admin panel
        if (orgRoles && orgRoles.length > 0) {
          const firstOrg = orgRoles[0];
          const orgSlug = (firstOrg.organization as any)?.slug;
          if (orgSlug) {
            return NextResponse.redirect(`${origin}/o/${orgSlug}/admin`);
          }
        }

        // For regular players & captains, send to their Profile / Squads dashboard
        return NextResponse.redirect(`${origin}/profile`);
      }

      return NextResponse.redirect(`${origin}/`)
    } else {
      console.error("Auth session exchange error:", error)
    }
  }

  // Return the user to login if verification or session exchange failed
  return NextResponse.redirect(`${origin}/login?error=Verification_Failed`)
}
