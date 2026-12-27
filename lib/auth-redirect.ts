/**
 * Validates that a requested redirect path is safe for internal navigation.
 * Prevents Open Redirect vulnerabilities (protocol-relative '//' or external URLs).
 */
export function sanitizeRedirectPath(path: string | null | undefined): string | null {
  if (!path) return null;
  let decoded = path.trim();
  try {
    decoded = decodeURIComponent(decoded);
  } catch {}

  // Must start with single slash and NOT double slash (protocol-relative) or backslash
  if (decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.startsWith("/\\")) {
    return decoded;
  }
  return null;
}

export function isPotentialAdminRoute(path: string | null | undefined): boolean {
  const safePath = sanitizeRedirectPath(path);
  if (!safePath) return false;
  return safePath === "/admin" || safePath.startsWith("/admin/") || /^\/o\/[^/]+\/admin(\/.*)?$/.test(safePath);
}

export interface UserRoleContextInfo {
  isSuperAdmin: boolean;
  orgRoles?: Array<{
    orgSlug: string;
    role?: string;
  }>;
}

/**
 * Resolves the appropriate post-login / post-registration destination:
 * 1. If target is an admin route (/admin, admin subdomain, /o/.../admin):
 *    - ONLY allowed if user is verified as Super Admin or Org Admin for that org.
 *    - If user lacks authority, routes safely to their authorized panel or /profile.
 * 2. If target is a standard user route (e.g. tournament registration, checkout, profile):
 *    - Always honors the return destination.
 * 3. Default fallback:
 *    - Super Admin -> /admin
 *    - Org Staff -> /o/{orgSlug}/admin
 *    - Players / Users -> /profile
 */
export function resolvePostAuthRedirect(
  requestedPath: string | null | undefined,
  roleContext: UserRoleContextInfo
): string {
  const safePath = sanitizeRedirectPath(requestedPath);

  if (safePath) {
    const isCentralAdminTarget = safePath === "/admin" || safePath.startsWith("/admin/");
    
    // Check if targeting an org admin route: /o/[orgSlug]/admin...
    const orgAdminMatch = safePath.match(/^\/o\/([^/]+)\/admin(\/.*)?$/);

    if (isCentralAdminTarget) {
      if (roleContext.isSuperAdmin) {
        return safePath;
      }
      // Not super admin: if they belong to an org, take them to their org panel, else /profile
      if (roleContext.orgRoles && roleContext.orgRoles.length > 0) {
        return `/o/${roleContext.orgRoles[0].orgSlug}/admin`;
      }
      return "/profile";
    }

    if (orgAdminMatch) {
      const targetOrgSlug = orgAdminMatch[1].toLowerCase();
      // Super admin can access any org admin panel
      if (roleContext.isSuperAdmin) {
        return safePath;
      }
      const hasOrgAccess = roleContext.orgRoles?.some(
        (r) => r.orgSlug.toLowerCase() === targetOrgSlug
      );
      if (hasOrgAccess) {
        return safePath;
      }
      // No authority for this specific org: redirect to their own org or profile
      if (roleContext.orgRoles && roleContext.orgRoles.length > 0) {
        return `/o/${roleContext.orgRoles[0].orgSlug}/admin`;
      }
      return "/profile";
    }

    // Standard user route (tournament registration, squad details, etc.)
    return safePath;
  }

  // Fallback defaults based on role authority
  if (roleContext.isSuperAdmin) {
    return "/admin";
  }

  if (roleContext.orgRoles && roleContext.orgRoles.length > 0) {
    return `/o/${roleContext.orgRoles[0].orgSlug}/admin`;
  }

  return "/profile";
}

/**
 * Detects subdomain context from the current browser hostname.
 * Works with wildcard domains: *.<hubDomain>, *.localhost
 * 
 * Examples:
 *   cspit.charusat.ac.in  → { type: 'org', slug: 'cspit' }
 *   admin.charusat.ac.in  → { type: 'admin' }
 *   org.charusat.ac.in    → { type: 'org-hub' }
 *   charusat.ac.in        → { type: 'main' }
 *   localhost:3000        → { type: 'main' }
 */
export interface SubdomainContext {
  type: 'main' | 'admin' | 'org' | 'org-hub';
  slug?: string;
}

export function getSubdomainContext(hostname?: string): SubdomainContext {
  const host = hostname || (typeof window !== 'undefined' ? window.location.hostname : '');
  const cleanHost = host.split(':')[0]; // strip port

  if (!cleanHost) return { type: 'main' };

  const isAdminDomain = cleanHost.startsWith('admin.');
  if (isAdminDomain) return { type: 'admin' };

  const hubDomain = (process.env.NEXT_PUBLIC_HUB_DOMAIN || 'spoural27.skullbreaker.in').toLowerCase();
  const hubPartsCount = hubDomain.split('.').length;
  const parts = cleanHost.split('.');
  const isHub = cleanHost.endsWith(hubDomain);
  const isLocalhost = cleanHost === 'localhost' || cleanHost.endsWith('.localhost');
  const isVercel = cleanHost.endsWith('.vercel.app');

  if (cleanHost === hubDomain || cleanHost === `www.${hubDomain}` || cleanHost === 'spoural27.skullbreaker.in') {
    return { type: 'main' };
  }

  // Only treat as subdomain for hubDomain or *.localhost (2+ parts, not 'localhost')
  const isSubdomain =
    !isVercel &&
    !isAdminDomain &&
    !cleanHost.startsWith('www.') &&
    ((isHub && parts.length === hubPartsCount + 1) || (isLocalhost && parts.length >= 2 && cleanHost !== 'localhost'));

  if (!isSubdomain) return { type: 'main' };

  const sub = parts[0].toLowerCase();
  if (sub === 'org') return { type: 'org-hub' };
  return { type: 'org', slug: sub };
}

/**
 * Converts an internal rewritten path to the correct subdomain-relative path.
 * On org subdomains, the proxy prepends /o/{slug}, so we strip it for client-side navigation.
 * On admin subdomains, the proxy prepends /admin, so we strip it.
 * On the main domain, paths are returned as-is.
 *
 * Examples (on cspit.charusat.ac.in):
 *   /o/cspit/tournaments/spoural-bgmi → /tournaments/spoural-bgmi
 *   /o/cspit                          → /
 *   /profile                          → /profile (no change, not prefixed)
 *
 * Examples (on admin.charusat.ac.in):
 *   /admin/dashboard  → /dashboard
 *   /admin            → /
 */
export function toSubdomainAwarePath(internalPath: string, hostname?: string): string {
  const ctx = getSubdomainContext(hostname);

  if (ctx.type === 'org' && ctx.slug) {
    const prefix = `/o/${ctx.slug}`;
    if (internalPath === prefix) return '/';
    if (internalPath.startsWith(prefix + '/')) {
      return internalPath.slice(prefix.length) || '/';
    }
  }

  if (ctx.type === 'org-hub') {
    if (internalPath === '/org') return '/';
    if (internalPath.startsWith('/org/')) {
      return internalPath.slice(4) || '/';
    }
  }

  if (ctx.type === 'admin') {
    if (internalPath === '/admin') return '/';
    if (internalPath.startsWith('/admin/')) {
      return internalPath.slice(6) || '/';
    }
  }

  return internalPath;
}

/**
 * Gets the correct redirectTo value for the Sign In link.
 * Strips internal proxy prefixes so the path works after redirect on the same subdomain.
 */
export function getSubdomainAwareRedirectTo(pathname: string, hostname?: string): string {
  return toSubdomainAwarePath(pathname, hostname);
}
