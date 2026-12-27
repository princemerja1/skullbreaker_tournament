import { createClient, createServiceClient } from "@/lib/supabase/server";
import dns from "dns/promises";
import net from "net";

export const dynamic = "force-dynamic";

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 0) return true;                      // 0.0.0.0/8
    if (parts[0] === 10) return true;                     // 10.0.0.0/8
    if (parts[0] === 127) return true;                    // 127.0.0.0/8 (loopback)
    if (parts[0] === 169 && parts[1] === 254) return true;// 169.254.0.0/16 (link-local, cloud metadata)
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
    if (parts[0] === 192 && parts[1] === 168) return true;// 192.168.0.0/16
    if (parts[0] >= 224) return true;                     // 224.0.0.0/4 (multicast/reserved)
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::1" || normalized === "::") return true; // loopback/unspecified
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // Unique local fc00::/7
    if (normalized.startsWith("fe80")) return true; // Link-local
    if (normalized.startsWith("::ffff:")) {
      const v4 = normalized.substring(7);
      return isPrivateIp(v4);
    }
    return false;
  }
  return true;
}

function isAllowedHost(hostname: string): boolean {
  const lowerHost = hostname.toLowerCase();

  // Allowed patterns: SteamGridDB, Unsplash, CHARUSAT domains
  const allowedPatterns = [
    /^([a-z0-9-]+\.)?steamgriddb\.com$/,
    /^images\.unsplash\.com$/,
    /^([a-z0-9-]+\.)?charusat\.ac\.in$/,
    /^([a-z0-9-]+\.)?skullbreaker\.in$/,
    /^([a-z0-9-]+\.)?spoural\.in$/,
  ];

  if (allowedPatterns.some((pattern) => pattern.test(lowerHost))) {
    return true;
  }

  // Dynamically allow Supabase host from configured environment
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    try {
      const parsedSupabase = new URL(supabaseUrl);
      if (lowerHost === parsedSupabase.hostname || lowerHost.endsWith(`.${parsedSupabase.hostname}`)) {
        return true;
      }
    } catch {}
  }

  // Allow localhost for local development if running on dev
  if (process.env.NODE_ENV !== "production" && (lowerHost === "localhost" || lowerHost.endsWith(".localhost"))) {
    return true;
  }

  return false;
}

export async function GET(request: Request) {
  try {
    // 1. Authenticate Admin Session
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new Response("Unauthorized", { status: 401 });
    }

    const serviceClient = createServiceClient();
    const [{ data: superAdminRole }, { data: orgRoles }] = await Promise.all([
      serviceClient.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle(),
      serviceClient.from("org_admin_roles").select("role").eq("user_id", user.id).limit(1),
    ]);

    const isAuthorizedAdmin = !!superAdminRole || (orgRoles && orgRoles.length > 0);
    if (!isAuthorizedAdmin) {
      return new Response("Forbidden: Admin permissions required", { status: 403 });
    }

    // 2. Validate URL Parameter
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get("url");

    if (!imageUrl) {
      return new Response("Missing url parameter", { status: 400 });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      return new Response("Invalid URL format", { status: 400 });
    }

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return new Response("Only HTTP and HTTPS protocols are allowed", { status: 400 });
    }

    // 3. Check Hostname Allowlist
    if (!isAllowedHost(parsedUrl.hostname)) {
      return new Response("Host not permitted in image proxy", { status: 403 });
    }

    // 4. Resolve DNS and Check for Private IP ranges
    try {
      const addresses = await dns.lookup(parsedUrl.hostname, { all: true });
      const hasPrivateIp = addresses.some((record) => isPrivateIp(record.address));

      if (hasPrivateIp) {
        return new Response("Target resolves to a restricted IP address", { status: 403 });
      }
    } catch {
      return new Response("DNS resolution failed for target host", { status: 502 });
    }

    // 5. Fetch Image with Timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(imageUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return new Response(`Failed to fetch image: ${res.statusText}`, { status: res.status });
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) {
      return new Response("Target resource is not a valid image", { status: 400 });
    }

    const blob = await res.blob();

    return new Response(blob, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error: unknown) {
    console.error("Image Proxy Error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(message, { status: 500 });
  }
}
