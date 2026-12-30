import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";
import {
  normalizeIndianPhone,
  passwordSchema,
  signUpSchema,
} from "@/lib/validation/auth";

describe("production auth validation & security", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("enforces strong password rules", () => {
    expect(passwordSchema.safeParse("short").success).toBe(false);
    expect(passwordSchema.safeParse("alllowercase123!").success).toBe(false);
    expect(passwordSchema.safeParse("ALLUPPERCASE123!").success).toBe(false);
    expect(passwordSchema.safeParse("NoNumbersHere!!").success).toBe(false);
    expect(passwordSchema.safeParse("NoSymbolsHere12").success).toBe(false);
    expect(passwordSchema.safeParse("ValidCrew#2026!").success).toBe(true);
  });

  it("rejects mismatched confirm passwords, under-18 DOB, and Aadhaar-like strings in signup", () => {
    const mismatch = signUpSchema.safeParse({
      role: "worker",
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      dob: "2002-05-10",
      city: "Chennai",
      phone: "9876543210",
      password: "ValidCrew#2026!",
      confirmPassword: "DifferentCrew#2026!",
    });
    expect(mismatch.success).toBe(false);

    const underage = signUpSchema.safeParse({
      role: "worker",
      fullName: "Young User",
      email: "young@example.com",
      dob: "2015-05-10",
      city: "Chennai",
      phone: "",
      password: "ValidCrew#2026!",
      confirmPassword: "ValidCrew#2026!",
    });
    expect(underage.success).toBe(false);

    const agencyMissingOrg = signUpSchema.safeParse({
      role: "agency",
      fullName: "Agency Lead",
      email: "lead@example.com",
      dob: "1995-05-10",
      city: "Bengaluru",
      phone: "",
      orgName: "",
      orgCity: "",
      password: "ValidCrew#2026!",
      confirmPassword: "ValidCrew#2026!",
    });
    expect(agencyMissingOrg.success).toBe(false);

    const aadhaar = signUpSchema.safeParse({
      role: "worker",
      fullName: "Aarav 1234 5678 9012",
      email: "aarav@example.com",
      dob: "2002-05-10",
      city: "Chennai",
      phone: "",
      password: "ValidCrew#2026!",
      confirmPassword: "ValidCrew#2026!",
    });
    expect(aadhaar.success).toBe(false);

    const valid = signUpSchema.safeParse({
      role: "worker",
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      dob: "2002-05-10",
      city: "Chennai",
      phone: "9876543210",
      password: "Valid#1",
      confirmPassword: "Valid#1",
    });
    expect(valid.success).toBe(true);

    const validAgencyNoDob = signUpSchema.safeParse({
      role: "agency",
      fullName: "Kaveri Lead",
      email: "kaveri@example.com",
      phone: "9876543210",
      orgName: "Kaveri Events",
      orgCity: "Chennai",
      password: "Valid#1",
      confirmPassword: "Valid#1",
    });
    expect(validAgencyNoDob.success).toBe(true);

    const missingPhone = signUpSchema.safeParse({
      role: "worker",
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      dob: "2002-05-10",
      city: "Chennai",
      phone: "",
      password: "Valid#1",
      confirmPassword: "Valid#1",
    });
    expect(missingPhone.success).toBe(false);
  });

  it("normalizes Indian phone numbers cleanly", () => {
    expect(normalizeIndianPhone("98765 43210")).toBe("+919876543210");
    expect(normalizeIndianPhone("+91 9876543210")).toBe("+919876543210");
    expect(normalizeIndianPhone("12345")).toBeNull();
  });

  it("blocks open redirects and auth loops", () => {
    expect(sanitizeNextPath("/events/evt-wedding-chennai")).toBe("/events/evt-wedding-chennai");
    expect(sanitizeNextPath("https://evil.example")).toBeNull();
    expect(sanitizeNextPath("//evil.example")).toBeNull();
    expect(sanitizeNextPath("/\\evil.example")).toBeNull();
    expect(sanitizeNextPath("/signin")).toBeNull();
    expect(sanitizeNextPath("/signup")).toBeNull();
    expect(sanitizeNextPath("/auth/callback")).toBeNull();
  });

  it("fails closed in production when Turnstile secret is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const res = await verifyTurnstileToken({ token: "any-token" });
    expect(res.ok).toBe(false);
  });

  it("allows local dev verification when Turnstile secret is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const res = await verifyTurnstileToken({ token: "" });
    expect(res.ok).toBe(true);
    expect(res.skipped).toBe(true);
  });

  it("rejects missing Turnstile token when secret is configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    const res = await verifyTurnstileToken({ token: "" });
    expect(res.ok).toBe(false);
  });
});
