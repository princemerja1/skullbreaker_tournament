/**
 * Cloudflare Worker: Subdomain -> Path Rewriter for CHARUSAT SPOURAL Multi-Tenant Platform
 * 
 * Instructions:
 * 1. Go to Cloudflare Dashboard -> Workers & Pages -> Create Worker.
 * 2. Paste this code into the editor and save.
 * 3. Add a Route: `*.spoural.charusat.ac.in/*` -> Select this worker.
 * 4. Add DNS CNAME Record: `*` -> `spoural.charusat.ac.in` (Proxy status: Proxied ☁️).
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hostname = url.hostname;
    
    // Split hostname (e.g. "cspit.charusat.ac.in" -> ["cspit", "charusat", "ac", "in"])
    const parts = hostname.split('.');
    
    // Pass through if main domain or IP address
    if (parts.length <= 2 || parts[0] === 'www' || hostname === 'charusat.ac.in' || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
      return fetch(request);
    }
    
    const orgSlug = parts[0].toLowerCase();
    
    // Construct new path: /o/{orgSlug}{originalPath}
    const targetUrl = new URL(request.url);
    targetUrl.hostname = 'charusat.ac.in';
    
    if (!url.pathname.startsWith(`/o/${orgSlug}`)) {
      targetUrl.pathname = `/o/${orgSlug}${url.pathname}`;
    }

    // Clone request headers and add org context metadata
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-org-slug', orgSlug);
    requestHeaders.set('x-forwarded-host', hostname);

    const newRequest = new Request(targetUrl.toString(), {
      method: request.method,
      headers: requestHeaders,
      body: request.body,
      redirect: 'follow',
    });

    const response = await fetch(newRequest);

    // Return response with original headers
    return response;
  }
};
