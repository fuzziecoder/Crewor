import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { rankCandidatesForRole } from "@/lib/automation/auto-assign";
import { pickNextReplacement } from "@/lib/automation/waitlist";
import { DEFAULT_FEATURE_FLAGS, isCommunityEnabled } from "@/lib/config/features";
import { DEFAULT_EMAIL_TEMPLATES, renderEmailTemplate } from "@/lib/email/templates";
import { buildSafeCsv, sanitizeSpreadsheetCell } from "@/lib/export/spreadsheet";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import { containsPanOrAadhaar, customFormFieldSchema } from "@/lib/validation/events";

describe("Smart auto-assignment (Step 3)", () => {
  it("ranks matching city/skills highest and blocks overlapping conflicts", () => {
    const ranked = rankCandidatesForRole(
      [
        { id: "1", name: "A", city: "Chennai", skills: ["Hospitality"], languages: ["Tamil"], experienceShifts: 4, hasScheduleConflict: false, alreadyAssigned: false },
        { id: "2", name: "B", city: "Chennai", skills: ["Hospitality"], languages: ["Tamil"], experienceShifts: 10, hasScheduleConflict: true, alreadyAssigned: false },
        { id: "3", name: "C", city: "Mumbai", skills: [], languages: ["English"], experienceShifts: 1, hasScheduleConflict: false, alreadyAssigned: false },
      ],
      { requiredCount: 1, city: "Chennai", requiredSkills: ["Hospitality"], preferredLanguages: ["Tamil"] }
    );
    expect(ranked[0]?.candidate.id).toBe("1");
    expect(ranked.find((r) => r.candidate.id === "2")?.eligible).toBe(false);
  });
});

describe("Waitlist replacement (Step 4)", () => {
  it("picks highest-priority conflict-free candidate only", () => {
    const picked = pickNextReplacement([
      { id: "w1", name: "Conflict", waitlistedAt: "2026-12-01T00:00:00Z", priority: 1, hasConflict: true },
      { id: "w2", name: "Eligible", waitlistedAt: "2026-12-02T00:00:00Z", priority: 2, hasConflict: false },
    ]);
    expect(picked?.id).toBe("w2");
  });
});

describe("Email templates (Step 5)", () => {
  it("renders personalised variables cleanly", () => {
    const tpl = DEFAULT_EMAIL_TEMPLATES.find((t) => t.slug === "selected")!;
    const out = renderEmailTemplate(tpl.subject, {
      event_name: "AI Summit",
      role: "Registration",
    });
    expect(out).toBe("You're selected for AI Summit — Registration");
  });
});

describe("Spreadsheet formula escaping (Export security)", () => {
  it("prefixes formula characters with single quote", () => {
    expect(sanitizeSpreadsheetCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
    expect(sanitizeSpreadsheetCell("@SUM(A1)")).toBe("'@SUM(A1)");
    const csv = buildSafeCsv([{ name: "=EVIL()" }], [{ key: "name", label: "Name" }]);
    expect(csv).toContain("'=EVIL()");
  });
});

describe("PAN & Aadhaar blocking (Form builder security)", () => {
  it("blocks PAN numbers and Aadhaar/PAN form fields", () => {
    expect(containsPanOrAadhaar("ABCDE1234F")).toBe(true);
    expect(customFormFieldSchema.safeParse({ field_key: "pan_number", label: "PAN" }).success).toBe(false);
    expect(customFormFieldSchema.safeParse({ field_key: "gender", label: "Gender" }).success).toBe(false);
    expect(customFormFieldSchema.safeParse({ field_key: "gender", label: "Gender", reason: "Bridal suite dressing assistance" }).success).toBe(true);
  });
});

describe("Feature flags & i18n (Steps 13-14)", () => {
  it("keeps community & licensed payments disabled by default", () => {
    expect(isCommunityEnabled(DEFAULT_FEATURE_FLAGS)).toBe(false);
    expect(DEFAULT_FEATURE_FLAGS.licensed_payments).toBe(false);
  });

  it("provides English, Tamil, and Hindi translations", () => {
    expect(TRANSLATIONS.en.nav_home).toBe("Home");
    expect(TRANSLATIONS.ta.nav_home).toBe("முகப்பு");
    expect(TRANSLATIONS.hi.nav_home).toBe("होम");
  });
});

describe("Extensions SQL migration RLS coverage (Step 2)", () => {
  const sql = readFileSync(
    path.resolve(process.cwd(), "supabase/migrations/202612310001_creww_extensions.sql"),
    "utf8"
  );

  it("enables RLS on every new table and defaults flags to false", () => {
    for (const table of [
      "feature_flags",
      "event_form_fields",
      "event_tasks",
      "backup_crew",
      "email_templates",
      "email_logs",
      "push_subscriptions",
      "benefit_distributions",
      "organiser_checklists",
      "squads",
      "squad_members",
      "community_partners",
      "community_impact_reports",
      "user_reports",
    ]) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
    expect(sql).toContain("('community_ngo', false");
    expect(sql).toContain("('licensed_payments', false");
  });
});
