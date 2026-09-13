const store = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 5;

export function rateLimit(ip: string): { success: boolean; remaining: number } {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { success: true, remaining: MAX_REQUESTS - 1 };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { success: false, remaining: 0 };
  }

  entry.count += 1;
  return { success: true, remaining: MAX_REQUESTS - entry.count };
}

const searchStore = new Map<string, { count: number; resetAt: number }>();
const SEARCH_WINDOW_MS = 10 * 1000;
const SEARCH_MAX_REQUESTS = 30;

export function searchRateLimit(ip: string): { success: boolean; remaining: number } {
  const now = Date.now();
  const entry = searchStore.get(ip);

  if (!entry || now > entry.resetAt) {
    searchStore.set(ip, { count: 1, resetAt: now + SEARCH_WINDOW_MS });
    return { success: true, remaining: SEARCH_MAX_REQUESTS - 1 };
  }

  if (entry.count >= SEARCH_MAX_REQUESTS) {
    return { success: false, remaining: 0 };
  }

  entry.count += 1;
  return { success: true, remaining: SEARCH_MAX_REQUESTS - entry.count };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  const realIp = request.headers.get("x-real-ip");
  return realIp ?? "unknown";
}

