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
      // If explicit next parameter (such as /set-password) is provided, redirect to it immediately
      if (next) {
        return NextResponse.redirect(`${origin}${next}`)
      }

      // Check if logged in user has an Org Admin role
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const serviceClient = createServiceClient()
        const { data: orgRoles } = await serviceClient
          .from("org_admin_roles")
          .select("org_id, organization:organizations(slug)")
          .eq("user_id", user.id);

        if (orgRoles && orgRoles.length > 0) {
          const firstOrg = orgRoles[0];
          const orgSlug = (firstOrg.organization as any)?.slug;
          if (orgSlug) {
            return NextResponse.redirect(`${origin}/o/${orgSlug}/admin`);
          }
        }
      }

      return NextResponse.redirect(`${origin}/`)
    } else {
      console.error("Auth session exchange error:", error)
    }
  }

  // return the user to login if there was an error
  return NextResponse.redirect(`${origin}/login?error=Verification_Failed`)
}
