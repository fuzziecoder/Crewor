import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isAllowedAdminEmail } from "@/lib/auth/admin";
import { calculateReadingTimeMinutes, formatBlogDate, slugifyBlogTitle } from "@/lib/blog/utils";

describe("admin blog helpers & migration safety", () => {
  it("slugifies blog titles cleanly into URL-safe slugs", () => {
    expect(slugifyBlogTitle("Running Event Shifts Without WhatsApp Chaos!")).toBe(
      "running-event-shifts-without-whatsapp-chaos"
    );
    expect(slugifyBlogTitle("  18+ Safety & QR Check-In  ")).toBe(
      "18-safety-qr-check-in"
    );
  });

  it("formats blog publish dates gracefully", () => {
    expect(formatBlogDate("2027-01-01T10:00:00.000Z")).toMatch(/2027/);
    expect(formatBlogDate(null)).toBe("Recent");
    expect(formatBlogDate("not-a-date")).toBe("Recent");
  });

  it("enables RLS and platform-admin policies on blog_posts in migration", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/202701010001_admin_console_and_blogs.sql"
    );
    const sql = readFileSync(sqlPath, "utf8");
    expect(sql).toContain("alter table public.blog_posts enable row level security;");
    expect(sql).toContain("public.is_platform_admin");
    expect(sql).toContain("organisations_admin_update");
    expect(sql).toContain("events_admin_all");
    expect(sql).toContain("audit_log_admin_select");
    const ddlOnly = sql.split("insert into public.blog_posts")[0] ?? sql;
    expect(ddlOnly.toLowerCase()).not.toContain("aadhaar");
    expect(sql).toContain("lower(u.email) = 'creworadmin@gmail.com'");
  });

  it("allows admin login strictly for verified creworadmin@gmail.com", () => {
    expect(isAllowedAdminEmail("creworadmin@gmail.com", "2027-01-01T00:00:00Z")).toBe(true);
    expect(isAllowedAdminEmail("CreworAdmin@gmail.com", "2027-01-01T00:00:00Z")).toBe(true);
    expect(isAllowedAdminEmail("creworadmin@gmail.com", null)).toBe(false);
    expect(isAllowedAdminEmail("other@gmail.com", "2027-01-01T00:00:00Z")).toBe(false);
    expect(isAllowedAdminEmail(null, "2027-01-01T00:00:00Z")).toBe(false);
  });

  it("calculates reading time from word count accurately", () => {
    expect(calculateReadingTimeMinutes(["short text"])).toBe(1);
    const fourHundredWords = Array.from({ length: 400 }, () => "word").join(" ");
    expect(calculateReadingTimeMinutes([fourHundredWords])).toBe(2);
  });

  it("ensures blog SEO migration defines safe constraints", () => {
    const seoSql = readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202701010002_blog_seo_fields.sql"),
      "utf8"
    );
    expect(seoSql).toContain("focus_keyword");
    expect(seoSql).toContain("seo_title");
    expect(seoSql).toContain("meta_description");
    expect(seoSql).toContain("cover_alt");
    expect(seoSql).toContain("author_name");
    expect(seoSql).toContain("audience");
    expect(seoSql).toContain("canonical_url");
    expect(seoSql).toContain("noindex");
  });

  it("uses authenticated createClient in org verification route so auth.uid() trigger passes", () => {
    const routePath = path.resolve(
      process.cwd(),
      "src/app/api/admin/organisations/[id]/route.ts"
    );
    const source = readFileSync(routePath, "utf8");
    expect(source).toContain("createClient");
    expect(source).not.toContain("createAdminClient");
  });
});
