const AUTH_ROUTE_PATHS = new Set([
  "/login",
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
  "/onboarding",
]);

/**
 * Ensures redirect targets are strictly safe same-origin relative paths (prevents open redirects & auth loops).
 */
export function sanitizeNextPath(nextPath: string | null | undefined): string | null {
  if (!nextPath) return null;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  const pathname = trimmed.split("?")[0] ?? trimmed;
  if (AUTH_ROUTE_PATHS.has(pathname)) {
    return null;
  }
  return trimmed;
}

/**
 * Resolves the canonical site origin from environment variables or the incoming request.
 * Supports localhost, temporary Vercel preview domains, and custom production domains with zero hardcoded URLs.
 */
export function getSiteUrl(request?: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) {
    try {
      return new URL(envUrl).origin;
    } catch {
      // fall through to request origin
    }
  }

  if (request) {
    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    if (forwardedHost) {
      return `${forwardedProto}://${forwardedHost.split(",")[0]!.trim()}`;
    }
    try {
      return new URL(request.url).origin;
    } catch {
      // ignore
    }
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]!.trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
