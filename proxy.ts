import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  const rawHostname = request.headers.get('host') || ''
  const hostname = rawHostname.split(':')[0]
  const url = request.nextUrl.clone()
  const pathname = url.pathname

  // Check if admin domain (production or local dev)
  const isAdminDomain = hostname === 'admin.skullbreaker.in' || hostname.startsWith('admin.')

  // Disable /admin and /secret-admin access on the main production domain
  const isMainProductionDomain = hostname === 'skullbreaker.in' || hostname === 'www.skullbreaker.in'
  if (isMainProductionDomain && (
    pathname === '/admin' || pathname.startsWith('/admin/') ||
    pathname === '/secret-admin' || pathname.startsWith('/secret-admin/')
  )) {
    url.pathname = '/404'
    return NextResponse.rewrite(url)
  }

  // Define route exclusions for rewrite
  const isLoginPage = pathname.startsWith('/login')
  const isAuthPage = pathname.startsWith('/auth')
  const isApiRoute = pathname.startsWith('/api')
  const isSetPasswordPage = pathname.startsWith('/set-password')
  const isSuccessPage = pathname.startsWith('/success')

  // Initialize standard supabaseResponse to handle cookie refreshes
  let supabaseResponse = NextResponse.next({
    request,
  })

  // Set up Supabase client
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Determine if this request is trying to access admin panel routes
  const isTargetingAdmin =
    (isAdminDomain && !isLoginPage && !isAuthPage && !isApiRoute && !isSetPasswordPage && !isSuccessPage) ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/secret-admin');

  let user = null;
  if (isTargetingAdmin) {
    const { data } = await supabase.auth.getUser();
    user = data?.user || null;
  }

  // Auth protection check
  if (isTargetingAdmin && !user) {
    // If not authenticated, redirect to /login with original path preserved
    const redirectUrl = new URL('/login', request.url)
    const returnPath = pathname + (url.search || '')
    redirectUrl.searchParams.set('redirectTo', returnPath)
    const response = NextResponse.redirect(redirectUrl)
    
    // Copy headers and cookies from supabaseResponse so that cookie updates (like cleared sessions) propagate
    supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
    supabaseResponse.cookies.getAll().forEach(cookie => {
      response.cookies.set(cookie.name, cookie.value, {
        path: cookie.path,
        domain: cookie.domain,
        expires: cookie.expires,
        maxAge: cookie.maxAge,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
        httpOnly: cookie.httpOnly,
      })
    })
    return response
  }

  // Also protect the legacy secret-admin route if any links still point there
  if (pathname.startsWith('/secret-admin') && !user) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirectTo', pathname + (url.search || ''))
    const response = NextResponse.redirect(redirectUrl)
    supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
    supabaseResponse.cookies.getAll().forEach(cookie => {
      response.cookies.set(cookie.name, cookie.value, {
        path: cookie.path,
        domain: cookie.domain,
        expires: cookie.expires,
        maxAge: cookie.maxAge,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
        httpOnly: cookie.httpOnly,
      })
    })
    return response
  }

  // Check if it is an internal rewrite to avoid infinite redirect loops
  const isInternalRewrite = request.headers.get('x-internal-rewrite') === 'true'

  // Exclude static files and sw.js from rewrite logic
  const isStaticAsset = pathname === '/sw.js' || pathname.endsWith('.js') || pathname.endsWith('.json') || pathname.endsWith('.webmanifest');
  if (isStaticAsset) {
    return supabaseResponse;
  }

  // Handle subdomain rewrites/redirects for admin domain
  if (isAdminDomain && !isLoginPage && !isAuthPage && !isApiRoute && !isSetPasswordPage && !isSuccessPage) {
    // 1. If path is "/admin" or starts with "/admin/", redirect to remove the prefix (clean URL)
    if (!isInternalRewrite && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
      const cleanPath = pathname === '/admin' ? '/' : pathname.slice(6) // Remove '/admin' prefix
      const redirectUrl = new URL(cleanPath, request.url)
      const response = NextResponse.redirect(redirectUrl)
      
      // Copy headers and cookies
      supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
      supabaseResponse.cookies.getAll().forEach(cookie => {
        response.cookies.set(cookie.name, cookie.value, {
          path: cookie.path,
          domain: cookie.domain,
          expires: cookie.expires,
          maxAge: cookie.maxAge,
          secure: cookie.secure,
          sameSite: cookie.sameSite,
          httpOnly: cookie.httpOnly,
        })
      })
      return response
    }

    // 2. Otherwise, rewrite the URL internally to prepend /admin
    const targetPath = pathname === '/' ? '/admin' : `/admin${pathname}`
    url.pathname = targetPath
    
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set('x-internal-rewrite', 'true')
    
    const response = NextResponse.rewrite(url, {
      request: {
        headers: requestHeaders,
      }
    })
    
    // Copy headers and cookies from supabaseResponse so that cookies (like auth tokens) persist
    supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
    supabaseResponse.cookies.getAll().forEach(cookie => {
      response.cookies.set(cookie.name, cookie.value, {
        path: cookie.path,
        domain: cookie.domain,
        expires: cookie.expires,
        maxAge: cookie.maxAge,
        secure: cookie.secure,
        sameSite: cookie.sameSite,
        httpOnly: cookie.httpOnly,
      })
    })
    return response
  }

  // Handle Organization Subdomains (e.g. thunderbolt.skullbreaker.in -> /o/thunderbolt, org.skullbreaker.in -> /org)
  const isVercelDomain = hostname.endsWith('.vercel.app');
  const isSkullbreakerDomain = hostname.endsWith('skullbreaker.in');
  const isLocalhostDomain = hostname === 'localhost' || hostname.endsWith('.localhost') || hostname === '127.0.0.1';

  // Subdomains should only be parsed for skullbreaker.in (e.g. org.skullbreaker.in) or local *.localhost, NOT vercel.app deployments
  const hostParts = hostname.split('.')
  const isSubdomain = 
    !isVercelDomain && 
    !isAdminDomain && 
    !hostname.startsWith('www.') && 
    ((isSkullbreakerDomain && hostParts.length === 3) || (isLocalhostDomain && hostParts.length >= 2 && hostname !== 'localhost'));
  
  if (isSubdomain && !isLoginPage && !isAuthPage && !isApiRoute && !isSetPasswordPage && !isInternalRewrite) {
    const orgSlug = hostParts[0].toLowerCase()

    if (orgSlug === 'org') {
      // org.skullbreaker.in -> /org B2B Showcase & Prepaid Hub
      if (pathname === '/' || !pathname.startsWith('/org')) {
        const targetPath = `/org${pathname === '/' ? '' : pathname}`
        url.pathname = targetPath
        
        const requestHeaders = new Headers(request.headers)
        requestHeaders.set('x-internal-rewrite', 'true')
        requestHeaders.set('x-is-org-hub', 'true')
        
        const response = NextResponse.rewrite(url, {
          request: {
            headers: requestHeaders,
          }
        })
        
        supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
        supabaseResponse.cookies.getAll().forEach(cookie => {
          response.cookies.set(cookie.name, cookie.value, {
            path: cookie.path,
            domain: cookie.domain,
            expires: cookie.expires,
            maxAge: cookie.maxAge,
            secure: cookie.secure,
            sameSite: cookie.sameSite,
            httpOnly: cookie.httpOnly,
          })
        })
        return response
      }
    } else if (!pathname.startsWith(`/o/${orgSlug}`)) {
      const targetPath = `/o/${orgSlug}${pathname === '/' ? '' : pathname}`
      url.pathname = targetPath
      
      const requestHeaders = new Headers(request.headers)
      requestHeaders.set('x-internal-rewrite', 'true')
      requestHeaders.set('x-org-slug', orgSlug)
      
      const response = NextResponse.rewrite(url, {
        request: {
          headers: requestHeaders,
        }
      })
      
      supabaseResponse.headers.forEach((value, key) => response.headers.set(key, value))
      supabaseResponse.cookies.getAll().forEach(cookie => {
        response.cookies.set(cookie.name, cookie.value, {
          path: cookie.path,
          domain: cookie.domain,
          expires: cookie.expires,
          maxAge: cookie.maxAge,
          secure: cookie.secure,
          sameSite: cookie.sameSite,
          httpOnly: cookie.httpOnly,
        })
      })
      return response
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
