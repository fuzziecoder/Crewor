import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPLICATION_FORM_TEMPLATES,
  BANNED_DOC_PATTERN,
  DRESS_CODE_PRESETS,
  buildFieldsFromTemplate,
} from "@/lib/forms/templates";

describe("CRW-043: Dress code presets & dynamic application form templates", () => {
  it("includes both required formal dress code presets", () => {
    expect(DRESS_CODE_PRESETS).toContain(
      "Black formal shirt, Black formal pants, Black formal shoes"
    );
    expect(DRESS_CODE_PRESETS).toContain(
      "Black Business Formals, Black Blazer, Black Formal Shoes"
    );
  });

  it("provides all 4 templates without any Aadhaar/PAN fields", () => {
    expect(APPLICATION_FORM_TEMPLATES.map((t) => t.id)).toEqual([
      "general",
      "wedding",
      "tech",
      "catering",
    ]);

    for (const tpl of APPLICATION_FORM_TEMPLATES) {
      const fields = buildFieldsFromTemplate(tpl.id);
      expect(fields.length).toBeGreaterThanOrEqual(5);
      for (const f of fields) {
        expect(BANNED_DOC_PATTERN.test(f.fieldKey)).toBe(false);
        expect(BANNED_DOC_PATTERN.test(f.label)).toBe(false);
      }
    }
  });

  it("blocks Aadhaar and PAN keywords via BANNED_DOC_PATTERN", () => {
    expect(BANNED_DOC_PATTERN.test("Aadhaar card copy")).toBe(true);
    expect(BANNED_DOC_PATTERN.test("Upload PAN")).toBe(true);
    expect(BANNED_DOC_PATTERN.test("Recent photograph")).toBe(false);
  });

  it("enforces RLS, private bucket, QR trigger, and ownership in migration SQL", () => {
    const sqlPath = path.join(
      process.cwd(),
      "supabase/migrations/202612310003_dynamic_application_forms.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");
    expect(sql).toContain("alter table public.event_form_fields enable row level security");
    expect(sql).toContain("alter table public.application_answers enable row level security");
    expect(sql).toContain("'application-files'");
    expect(sql).toContain("assign_qr_pass_code");
    expect(sql).toContain("events_write_org_staff");
  });

  it("replaces Saved with Shifts in worker bottom navigation", () => {
    const shellPath = path.join(process.cwd(), "src/components/layout/app-shell.tsx");
    const content = fs.readFileSync(shellPath, "utf8");
    expect(content).toContain('{ href: "/schedule", label: "Shifts", icon: "events" }');
    expect(content).not.toContain('label: "Saved"');
  });
});
