import { describe, expect, it } from "vitest";
import {
  getHomeRouteForRole,
  parseSessionCookie,
  sanitizeNextPath,
} from "@/lib/auth/session";

describe("app session & role routing", () => {
  it("routes each role to its own home screen", () => {
    expect(getHomeRouteForRole("worker")).toBe("/events");
    expect(getHomeRouteForRole("agency")).toBe("/agency");
    expect(getHomeRouteForRole("team_leader")).toBe("/leader/team");
  });

  it("allows safe internal return paths and rejects external redirects", () => {
    expect(sanitizeNextPath("/events/evt-wedding-chennai")).toBe("/events/evt-wedding-chennai");
    expect(sanitizeNextPath("https://evil.example")).toBeNull();
    expect(sanitizeNextPath("//evil.example")).toBeNull();
    expect(sanitizeNextPath("/login")).toBeNull();
  });

  it("parses valid session cookies and rejects corrupt ones", () => {
    const raw = encodeURIComponent(
      JSON.stringify({ userId: "u1", email: "a@b.com", role: "agency", isAdmin: false, onboarded: true })
    );
    const session = parseSessionCookie(raw);
    expect(session?.role).toBe("agency");
    expect(session?.onboarded).toBe(true);
    expect(parseSessionCookie("not-json")).toBeNull();
  });
});
