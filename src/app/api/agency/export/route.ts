import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { buildSafeExcelXml } from "@/lib/export/spreadsheet";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const allowedColumns = ["name", "role", "city", "status", "languages", "experience", "phone"] as const;
type ExportColumn = (typeof allowedColumns)[number];

const exportRowSchema = z.object({
  name: z.string(),
  role: z.string().optional().default("Crew"),
  city: z.string().optional().default(""),
  status: z.string().optional().default("applied"),
  languages: z.string().optional().default(""),
  experience: z.string().optional().default(""),
  phone: z.string().optional().default(""),
});

const exportRequestSchema = z.object({
  eventId: z.string().min(1),
  eventTitle: z.string().optional(),
  includePhone: z.boolean().default(false),
  columns: z.array(z.enum(allowedColumns)).min(1).default(["name", "role", "city", "status", "languages", "experience"]),
  rows: z.array(exportRowSchema).optional(),
});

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
    .select("status, profiles(full_name, city, skills, phone_share_consent, phone)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  const rows = (appRows ?? []).map((row) => {
    const rawProfile = row.profiles as
      | {
          full_name?: string | null;
          city?: string | null;
          skills?: string[] | null;
          phone_share_consent?: boolean | null;
          phone?: string | null;
        }
      | Array<{
          full_name?: string | null;
          city?: string | null;
          skills?: string[] | null;
          phone_share_consent?: boolean | null;
          phone?: string | null;
        }>
      | null;
    const p = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;
    const canShowPhone = includePhone && Boolean(p?.phone_share_consent);
    return {
      name: p?.full_name || "Volunteer",
      role: defaultRole,
      city: p?.city || evt?.city || "",
      status: String(row.status),
      languages: "—",
      experience: Array.isArray(p?.skills) && p.skills.length > 0 ? p.skills.slice(0, 3).join(", ") : "Volunteer",
      phone: canShowPhone ? p?.phone || "" : "Hidden (consent not granted)",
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
  const labelMap: Record<ExportColumn, string> = {
    name: "Volunteer Name",
    role: "Role",
    city: "City",
    status: "Status",
    languages: "Languages",
    experience: "Experience",
    phone: "Phone (Consented Only)",
  };

  const colDefs = columns.map((key) => ({ key, label: labelMap[key] }));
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

  const cols: ExportColumn[] = includePhone
    ? ["name", "role", "city", "status", "languages", "experience", "phone"]
    : ["name", "role", "city", "status", "languages", "experience"];

  if (UUID_RE.test(eventId)) {
    const { title, rows } = await loadEventRowsFromDb(eventId, includePhone);
    return buildExcelResponse(eventId, title, rows, cols);
  }

  return buildExcelResponse(eventId, "Crewor Roster", [], cols);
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

  if (UUID_RE.test(eventId) && (!rows || rows.length === 0)) {
    const dbData = await loadEventRowsFromDb(eventId, includePhone);
    return buildExcelResponse(eventId, eventTitle || dbData.title, dbData.rows, columns);
  }

  const safeRows = (rows ?? []).map((r) => ({
    ...r,
    phone: includePhone ? r.phone || "Hidden (consent not granted)" : "",
  }));

  return buildExcelResponse(eventId, eventTitle || "Crewor Roster", safeRows, columns);
}
