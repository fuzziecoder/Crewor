import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parseWhatsAppPost } from "@/lib/ai/parse-whatsapp";
import { sendIndividually, type EmailProvider } from "@/lib/email";
import {
  createEventSchema,
  isApplicationWindowOpen,
  paymentDisputeSchema,
} from "@/lib/validation/events";

describe("WhatsApp import parser (Acceptance #3)", () => {
  it("extracts core fields, flags missing ones, and never auto-publishes", () => {
    const parsed = parseWhatsAppPost(`Grand Wedding Catering Crew
Chennai
24 waiters required
Pay: Rs. 1200 + dinner
Shift: 5:00 PM to 11:30 PM`);

    expect(parsed.autoPublishBlocked).toBe(true);
    expect(parsed.category).toBe("weddings");
    expect(parsed.city).toBe("Chennai");
    expect(parsed.headcount).toBe(24);
    expect(parsed.payAmountInr).toBe(1200);
    expect(parsed.payType).toBe("paid");
    expect(parsed.benefits).toContain("Meals");
    expect(parsed.missingFields).toContain("map_url");
    expect(parsed.missingFields).toContain("dress_code");
  });
});

describe("Single-recipient email delivery (Acceptance #9)", () => {
  it("sends one email call per unique recipient and never exposes other recipients", async () => {
    const sendSingle = vi.fn(async ({ to }: { to: string }) => ({ id: `id-${to}`, to }));
    const provider: EmailProvider = { sendSingle };

    const results = await sendIndividually(
      provider,
      ["a@example.com", "b@example.com", "A@example.com"],
      () => ({ subject: "You are selected", html: "<p>Accept your offer</p>" })
    );

    expect(sendSingle).toHaveBeenCalledTimes(2);
    expect(results.map((r) => r.to)).toEqual(["a@example.com", "b@example.com"]);
  });
});

describe("Event & window validation (Acceptance #4, #10)", () => {
  it("blocks applications outside the configured window", () => {
    const open = "2027-01-10T09:00:00Z";
    const close = "2027-01-11T18:00:00Z";
    expect(isApplicationWindowOpen(open, close, new Date("2027-01-10T08:59:59Z"))).toBe(false);
    expect(isApplicationWindowOpen(open, close, new Date("2027-01-10T12:00:00Z"))).toBe(true);
    expect(isApplicationWindowOpen(open, close, new Date("2027-01-11T18:00:01Z"))).toBe(false);
  });

  it("requires a stated reason when a role specifies gender", () => {
    const bad = createEventSchema.safeParse({
      title: "Boutique Launch",
      category: "promotions",
      city: "Chennai",
      venue_name: "Express Avenue",
      map_url: "https://maps.google.com/?q=Express+Avenue",
      pay_type: "paid",
      pay_amount_inr: 1000,
      headcount: 4,
      role_title: "Host",
      gender_requirement: "female",
    });
    expect(bad.success).toBe(false);
  });

  it("validates payment dispute notes and rejects Aadhaar-like numbers", () => {
    const bad = paymentDisputeSchema.safeParse({
      payment_id: "10000000-0000-4000-8000-000000000001",
      dispute_note: "Paid 800 instead of 1200 ref 1234 5678 9012",
    });
    expect(bad.success).toBe(false);

    const good = paymentDisputeSchema.safeParse({
      payment_id: "10000000-0000-4000-8000-000000000001",
      dispute_note: "Agreed pay was Rs 1200, received Rs 900 only.",
    });
    expect(good.success).toBe(true);
  });
});

describe("Phase 1 SQL migration RLS audit (CRW-023)", () => {
  const sql = readFileSync(
    path.resolve(process.cwd(), "supabase/migrations/202612290002_phase1_mvp.sql"),
    "utf8"
  );

  it("enables RLS on every Phase 1 table", () => {
    for (const table of [
      "venues",
      "events",
      "positions",
      "shifts",
      "benefits",
      "teams",
      "applications",
      "application_history",
      "offers",
      "assignments",
      "channels",
      "messages",
      "notifications",
      "attendance",
      "incidents",
      "incident_history",
      "payments",
      "certificates",
    ]) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it("contains atomic accept_offer, verified-only publish, window guard, and duplicate QR block", () => {
    expect(sql).toContain("guard_event_publish");
    expect(sql).toContain("guard_application_window");
    expect(sql).toContain("create or replace function public.accept_offer");
    expect(sql).toContain("for update");
    expect(sql).toContain("assignment_id uuid not null unique");
    expect(sql).toContain("can_access_event_group");
  });
});
