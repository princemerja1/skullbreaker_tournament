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
      // Resolve role context to authorize target and pick smart defaults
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
            .select("org_id, role, organization:organizations(slug)")
            .eq("user_id", user.id),
        ]);

        const roleContext = {
          isSuperAdmin: !!superAdminRole,
          orgRoles: (orgRoles || []).map((r) => {
            const org = r.organization as { slug?: string } | null;
            return {
              orgSlug: org?.slug || "",
              role: r.role,
            };
          }),
        };

        // 1. If explicit next parameter provided, validate permissions for that path
        if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')) {
          const isCentralAdmin = next === '/admin' || next.startsWith('/admin/');
          const orgMatch = next.match(/^\/o\/([^/]+)\/admin(\/.*)?$/);

          if (isCentralAdmin) {
            if (roleContext.isSuperAdmin) {
              return NextResponse.redirect(`${origin}${next}`);
            }
            // Not authorized for central admin -> route to org or profile
            if (roleContext.orgRoles.length > 0) {
              return NextResponse.redirect(`${origin}/o/${roleContext.orgRoles[0].orgSlug}/admin`);
            }
            return NextResponse.redirect(`${origin}/profile`);
          }

          if (orgMatch) {
            const requestedOrgSlug = orgMatch[1].toLowerCase();
            const hasAccess = roleContext.isSuperAdmin || roleContext.orgRoles.some(
              (r) => r.orgSlug.toLowerCase() === requestedOrgSlug
            );
            if (hasAccess) {
              return NextResponse.redirect(`${origin}${next}`);
            }
            // Not authorized for this org -> route to their org or profile
            if (roleContext.orgRoles.length > 0) {
              return NextResponse.redirect(`${origin}/o/${roleContext.orgRoles[0].orgSlug}/admin`);
            }
            return NextResponse.redirect(`${origin}/profile`);
          }

          // Normal user route (tournament register, etc.)
          return NextResponse.redirect(`${origin}${next}`);
        }

        // 2. Default fallback destination based on roles
        if (roleContext.isSuperAdmin) {
          return NextResponse.redirect(`${origin}/admin`);
        }

        if (roleContext.orgRoles.length > 0 && roleContext.orgRoles[0].orgSlug) {
          return NextResponse.redirect(`${origin}/o/${roleContext.orgRoles[0].orgSlug}/admin`);
        }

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
