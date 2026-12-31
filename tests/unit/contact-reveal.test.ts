import { describe, expect, it } from "vitest";
import {
  formatIndianPhoneDisplay,
  isContactRevealStatus,
  resolveCardContact,
} from "@/lib/profile/contact-reveal";

describe("contact reveal rules", () => {
  it("keeps phone and email strictly null before selection", () => {
    for (const status of ["applied", "shortlisted", "waitlisted", "rejected", "withdrawn"]) {
      expect(isContactRevealStatus(status)).toBe(false);
      const res = resolveCardContact({
        status,
        phone: "+919876543210",
        email: "worker@example.com",
      });
      expect(res).toEqual({
        state: "locked",
        revealed: false,
        phone: null,
        email: null,
      });
    }
  });

  it("reveals phone and email after selection", () => {
    for (const status of ["selected", "accepted", "confirmed"]) {
      expect(isContactRevealStatus(status)).toBe(true);
      const res = resolveCardContact({
        status,
        phone: "+919876543210",
        email: "worker@example.com",
      });
      expect(res).toEqual({
        state: "revealed",
        revealed: true,
        phone: "+919876543210",
        email: "worker@example.com",
      });
    }
  });

  it("formats Indian mobile numbers cleanly for display", () => {
    expect(formatIndianPhoneDisplay("+919876543210")).toBe("+91 98765 43210");
    expect(formatIndianPhoneDisplay("9876543210")).toBe("+91 98765 43210");
    expect(formatIndianPhoneDisplay(null)).toBe("");
  });
});
