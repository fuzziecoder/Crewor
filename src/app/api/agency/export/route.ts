import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { buildSafeExcelXml } from "@/lib/export/spreadsheet";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const allowedColumns = [
  "name",
  "age",
  "city",
  "role",
  "email",
  "languages",
  "status",
  "experience",
  "phone",
] as const;
type ExportColumn = (typeof allowedColumns)[number];

const DEFAULT_EXPORT_COLUMNS: ExportColumn[] = [
  "name",
  "age",
  "city",
  "role",
  "email",
  "languages",
];

const exportRowSchema = z.object({
  name: z.string(),
  age: z.string().optional().default(""),
  city: z.string().optional().default(""),
  role: z.string().optional().default("Crew"),
  email: z.string().optional().default(""),
  languages: z.string().optional().default(""),
  status: z.string().optional().default("applied"),
  experience: z.string().optional().default(""),
  phone: z.string().optional().default(""),
});

const exportRequestSchema = z.object({
  eventId: z.string().min(1),
  eventTitle: z.string().optional(),
  includePhone: z.boolean().default(false),
  columns: z.array(z.enum(allowedColumns)).min(1).default(DEFAULT_EXPORT_COLUMNS),
  rows: z.array(exportRowSchema).optional(),
});

function calcAgeFromDob(dob: string | null | undefined): string {
  if (!dob) return "—";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age < 120 ? String(age) : "—";
}

async function loadEventRowsFromDb(eventId: string, includePhone: boolean) {
  const supabase = await createClient();
  const { data: evt } = await supabase
    .from("events")
    .select("title, city, positions(title)")
    .eq("id", eventId)
    .maybeSingle();

  const positions = Array.isArray(evt?.positions) ? evt.positions : [];
  const defaultRole =
    (positions[0] as { title?: string } | undefined)?.title || "Crew";

  const { data: appRows } = await supabase
    .from("applications")
    .select("id, worker_id, status")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  const workerIds = Array.from(new Set((appRows ?? []).map((r) => String(r.worker_id))));
  const profileMap = new Map<
    string,
    { display_name?: string | null; dob?: string | null; city?: string | null; languages?: string[] | null; skills?: string[] | null }
  >();
  const emailMap = new Map<string, string>();
  const answerLangMap = new Map<string, string>();
  const answerAgeMap = new Map<string, string>();

  if (workerIds.length > 0) {
    try {
      const admin = createAdminClient();
      const [{ data: profiles }, { data: ansRows }] = await Promise.all([
        admin
          .from("profiles")
          .select("id, display_name, dob, city, languages, skills")
          .in("id", workerIds),
        admin
          .from("application_answers")
          .select("application_id, field_key, answer_value")
          .in(
            "application_id",
            (appRows ?? []).map((r) => String(r.id))
          )
          .in("field_key", ["languages", "age"]),
      ]);

      for (const p of profiles ?? []) {
        profileMap.set(String(p.id), p);
      }

      for (const ans of ansRows ?? []) {
        const aid = String(ans.application_id);
        const val = Array.isArray(ans.answer_value)
          ? ans.answer_value.join(", ")
          : String(ans.answer_value ?? "");
        if (ans.field_key === "languages" && val) answerLangMap.set(aid, val);
        if (ans.field_key === "age" && val) answerAgeMap.set(aid, val);
      }

      await Promise.all(
        workerIds.map(async (wid) => {
          const { data: u } = await admin.auth.admin.getUserById(wid);
          if (u?.user?.email) emailMap.set(wid, u.user.email);
        })
      );
    } catch {
      // Safe fallback if admin client isn't available
    }
  }

  const rows = (appRows ?? []).map((row) => {
    const aid = String(row.id);
    const wid = String(row.worker_id);
    const p = profileMap.get(wid);
    const langFromProfile = Array.isArray(p?.languages) ? p.languages.filter(Boolean).join(", ") : "";
    const skills = Array.isArray(p?.skills) ? p.skills.filter(Boolean).join(", ") : "";
    return {
      name: p?.display_name || "Volunteer",
      age: answerAgeMap.get(aid) || calcAgeFromDob(p?.dob),
      city: p?.city || evt?.city || "—",
      role: defaultRole,
      email: emailMap.get(wid) || "—",
      languages: answerLangMap.get(aid) || langFromProfile || "—",
      status: String(row.status),
      experience: skills || "—",
      phone: includePhone ? "Consent required" : "",
    };
  });

  return { title: evt?.title ? String(evt.title) : "Crewor Roster", rows };
}

function buildExcelResponse(
  eventId: string,
  title: string,
  rows: Array<Record<string, unknown>>,
  columns: ExportColumn[]
) {
  const meta: Record<ExportColumn, { label: string; width: number }> = {
    name: { label: "Name", width: 150 },
    age: { label: "Age", width: 70 },
    city: { label: "City", width: 120 },
    role: { label: "Role", width: 130 },
    email: { label: "Email ID", width: 220 },
    languages: { label: "Languages", width: 170 },
    status: { label: "Status", width: 100 },
    experience: { label: "Experience", width: 180 },
    phone: { label: "Phone (Consented)", width: 140 },
  };

  const colDefs = columns.map((key) => ({
    key,
    label: meta[key].label,
    width: meta[key].width,
  }));
  const xml = buildSafeExcelXml(rows, colDefs, title);
  const safeFile = eventId.replace(/[^a-z0-9-_]/gi, "") || "event";

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="crewor-${safeFile}.xls"`,
      "Cache-Control": "no-store",
      "X-Audit-Action": "agency_roster_export_excel",
    },
  });
}

export async function GET(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (session.role !== "agency" && !session.isAdmin) {
    return NextResponse.json(
      { error: "Only authorised agency staff can export rosters." },
      { status: 403 }
    );
  }

  const url = new URL(request.url);
  const eventId = url.searchParams.get("eventId")?.trim() || "";
  const includePhone = url.searchParams.get("includePhone") === "true";

  if (!eventId) {
    return NextResponse.json({ error: "Missing eventId." }, { status: 400 });
  }

  if (UUID_RE.test(eventId)) {
    const { title, rows } = await loadEventRowsFromDb(eventId, includePhone);
    return buildExcelResponse(eventId, title, rows, DEFAULT_EXPORT_COLUMNS);
  }

  return buildExcelResponse(eventId, "Crewor Roster", [], DEFAULT_EXPORT_COLUMNS);
}

export async function POST(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (session.role !== "agency" && !session.isAdmin) {
    return NextResponse.json(
      { error: "Only authorised agency staff can export rosters." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export request." }, { status: 400 });
  }

  const { eventId, eventTitle, includePhone, columns, rows } = parsed.data;

  // Always prefer fresh server-side DB enrichment for real UUID events (includes Age & Email)
  if (UUID_RE.test(eventId)) {
    const dbData = await loadEventRowsFromDb(eventId, includePhone);
    return buildExcelResponse(eventId, eventTitle || dbData.title, dbData.rows, columns);
  }

  const safeRows = (rows ?? []).map((r) => ({
    ...r,
    phone: includePhone ? r.phone || "Consent required" : "",
  }));

  return buildExcelResponse(eventId, eventTitle || "Crewor Roster", safeRows, columns);
}
