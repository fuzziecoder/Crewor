import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const INDIAN_PHONE_RE = /(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
const AADHAAR_LIKE_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const SENSITIVE_HEADER_KEYS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-supabase-auth",
  "proxy-authorization",
]);

export function redactSensitiveText(input: string): string {
  return input
    .replace(EMAIL_RE, "[email]")
    .replace(INDIAN_PHONE_RE, "[phone]")
    .replace(AADHAAR_LIKE_RE, "[redacted-id]");
}

function scrubRecord(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    const lower = key.toLowerCase();
    if (
      SENSITIVE_HEADER_KEYS.has(lower) ||
      lower.includes("token") ||
      lower.includes("secret") ||
      lower.includes("password") ||
      lower.includes("phone") ||
      lower.includes("email") ||
      lower.includes("aadhaar")
    ) {
      out[key] = "[redacted]";
      continue;
    }
    out[key] = typeof value === "string" ? redactSensitiveText(value) : value;
  }
  return out;
}

/**
 * Strips personal data, auth headers, tokens, emails, phone numbers, and
 * Aadhaar-like numbers before any error event leaves Crewor for Sentry.
 */
export function scrubSentryEvent(event: ErrorEvent): ErrorEvent {
  if (event.message) {
    event.message = redactSensitiveText(event.message);
  }

  if (event.user) {
    event.user = event.user.id ? { id: String(event.user.id) } : undefined;
  }

  if (event.request) {
    if (event.request.headers) {
      const cleanedHeaders: Record<string, string> = {};
      for (const [k, v] of Object.entries(event.request.headers)) {
        if (!SENSITIVE_HEADER_KEYS.has(k.toLowerCase())) {
          cleanedHeaders[k] = typeof v === "string" ? redactSensitiveText(v) : String(v);
        }
      }
      event.request.headers = cleanedHeaders;
    }
    if (typeof event.request.query_string === "string") {
      event.request.query_string = redactSensitiveText(event.request.query_string);
    }
    if (event.request.cookies) {
      delete event.request.cookies;
    }
    if (event.request.data && typeof event.request.data === "object") {
      event.request.data = scrubRecord(event.request.data as Record<string, unknown>);
    } else if (typeof event.request.data === "string") {
      event.request.data = redactSensitiveText(event.request.data);
    }
  }

  if (event.exception?.values) {
    for (const ex of event.exception.values) {
      if (ex.value) {
        ex.value = redactSensitiveText(ex.value);
      }
    }
  }

  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map((b) => scrubSentryBreadcrumb(b) ?? b);
  }

  return event;
}

export function scrubSentryBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  const next: Breadcrumb = { ...breadcrumb };
  if (next.message) {
    next.message = redactSensitiveText(next.message);
  }
  if (next.data && typeof next.data === "object") {
    next.data = scrubRecord(next.data as Record<string, unknown>);
  }
  return next;
}
