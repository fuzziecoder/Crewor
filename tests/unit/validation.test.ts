import { describe, expect, it } from "vitest";
import {
  containsAadhaarLikeNumber,
  isAtLeast18,
  organisationOnboardingSchema,
  profileOnboardingSchema,
} from "@/lib/validation/auth";

describe("age 18+ validation", () => {
  const ref = new Date("2026-12-29T00:00:00Z");

  it("allows a user who turns 18 today", () => {
    expect(isAtLeast18("2008-12-29", ref)).toBe(true);
  });

  it("blocks a user who is still 17", () => {
    expect(isAtLeast18("2008-12-30", ref)).toBe(false);
  });

  it("rejects invalid calendar dates", () => {
    expect(isAtLeast18("2005-02-30", ref)).toBe(false);
  });
});

describe("no-Aadhaar safeguard", () => {
  it("flags 12-digit and 4-4-4 grouped numbers", () => {
    expect(containsAadhaarLikeNumber("123456789012")).toBe(true);
    expect(containsAadhaarLikeNumber("ID 1234 5678 9012")).toBe(true);
    expect(containsAadhaarLikeNumber("ID 1234-5678-9012")).toBe(true);
  });

  it("allows normal names and text", () => {
    expect(containsAadhaarLikeNumber("Arjun Nair")).toBe(false);
    expect(containsAadhaarLikeNumber("Chennai Events Crew")).toBe(false);
  });
});

describe("onboarding schemas", () => {
  it("accepts a valid 18+ worker profile", () => {
    const result = profileOnboardingSchema.safeParse({
      display_name: "Meera Krishnan",
      dob: "2002-04-15",
      city: "Chennai",
      skills: ["registration", "hospitality"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects an underage worker profile", () => {
    const result = profileOnboardingSchema.safeParse({
      display_name: "Young Applicant",
      dob: "2012-01-01",
      city: "Bengaluru",
    });
    expect(result.success).toBe(false);
  });

  it("rejects Aadhaar-like numbers in agency onboarding name", () => {
    const result = organisationOnboardingSchema.safeParse({
      name: "Agency 1234 5678 9012",
      city: "Mumbai",
    });
    expect(result.success).toBe(false);
  });
});
