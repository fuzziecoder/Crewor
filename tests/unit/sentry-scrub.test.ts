import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import {
  redactSensitiveText,
  scrubSentryBreadcrumb,
  scrubSentryEvent,
} from "@/lib/sentry/scrub";

describe("Sentry PII scrubbing", () => {
  it("redacts emails, Indian phone numbers, and Aadhaar-like 12-digit numbers", () => {
    const raw =
      "Failed for aarav@example.com phone +91 98765 43210 id 1234 5678 9012";
    const cleaned = redactSensitiveText(raw);

    expect(cleaned).not.toContain("aarav@example.com");
    expect(cleaned).not.toContain("98765 43210");
    expect(cleaned).not.toContain("1234 5678 9012");
    expect(cleaned).toContain("[email]");
    expect(cleaned).toContain("[phone]");
    expect(cleaned).toContain("[redacted-id]");
  });

  it("strips auth headers, cookies, user email/ip, and sensitive request fields", () => {
    const event: ErrorEvent = {
      type: undefined,
      message: "Signup error for meera@crewor.in",
      user: {
        id: "user-1",
        email: "meera@crewor.in",
        ip_address: "203.0.113.10",
        username: "meera",
      },
      request: {
        headers: {
          Authorization: "Bearer super-secret-jwt",
          Cookie: "sb-auth=secret",
          "User-Agent": "Mozilla/5.0",
        },
        cookies: { session: "abc" },
        query_string: "email=meera@crewor.in&tab=profile",
        data: {
          phone: "+919840012345",
          password: "secret-password",
          note: "contact +91 98400 12345",
        },
      },
      exception: {
        values: [{ value: "Invalid phone 9840012345" }],
      },
    };

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.message).toBe("Signup error for [email]");
    expect(scrubbed.user).toEqual({ id: "user-1" });
    expect(scrubbed.request?.headers).toEqual({ "User-Agent": "Mozilla/5.0" });
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.query_string).toBe("email=[email]&tab=profile");
    expect(scrubbed.request?.data).toEqual({
      phone: "[redacted]",
      password: "[redacted]",
      note: "contact [phone]",
    });
    expect(scrubbed.exception?.values?.[0]?.value).toBe("Invalid phone [phone]");
  });

  it("scrubs sensitive fields in breadcrumbs", () => {
    const crumb = scrubSentryBreadcrumb({
      message: "POST /api/profile for priya@example.com",
      data: {
        email: "priya@example.com",
        token: "xyz",
        route: "/profile",
      },
    });

    expect(crumb?.message).toBe("POST /api/profile for [email]");
    expect(crumb?.data).toEqual({
      email: "[redacted]",
      token: "[redacted]",
      route: "/profile",
    });
  });
});
