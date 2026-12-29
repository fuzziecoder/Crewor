import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = path.resolve(
  process.cwd(),
  "supabase/migrations/202612290001_phase0_foundation.sql"
);
const sql = readFileSync(migrationPath, "utf8");

describe("Phase 0 SQL migration safety checks", () => {
  it("enables RLS on every Phase 0 table", () => {
    for (const table of [
      "profiles",
      "profile_contacts",
      "organisations",
      "memberships",
      "audit_log",
    ]) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it("enforces 18+ age check on profiles and contains no Aadhaar column", () => {
    const sqlWithoutComments = sql.replace(/--.*$/gm, "").toLowerCase();
    expect(sqlWithoutComments).toContain("interval '18 years'");
    expect(sqlWithoutComments).not.toContain("aadhaar");
    expect(sqlWithoutComments).not.toContain("aadhar");
  });

  it("guards admin escalation and org verification status changes", () => {
    expect(sql).toContain("prevent_admin_escalation");
    expect(sql).toContain("guard_organisation_verification");
  });
});
