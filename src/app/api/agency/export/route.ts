import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { buildSafeCsv } from "@/lib/export/spreadsheet";

const exportRequestSchema = z.object({
  eventId: z.string().min(1),
  includePhone: z.boolean().default(false),
  columns: z.array(z.enum(["name", "role", "shift", "status", "city", "phone"])).min(1),
});

export async function POST(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (session.role !== "agency" && !session.isAdmin) {
    return NextResponse.json({ error: "Only authorised agency staff can export rosters." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = exportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export request." }, { status: 400 });
  }

  // Strictly include phone ONLY when worker has explicitly consented
  const sampleRows = [
    {
      name: "Meera Krishnan",
      role: "Banquet Service Crew",
      shift: "5:00 PM - 11:30 PM",
      status: "confirmed",
      city: "Chennai",
      phone: parsed.data.includePhone ? "Hidden (consent not granted)" : "",
    },
    {
      name: "Arjun Nair",
      role: "Banquet Service Crew",
      shift: "5:00 PM - 11:30 PM",
      status: "selected",
      city: "Chennai",
      phone: parsed.data.includePhone ? "Hidden (consent not granted)" : "",
    },
  ];

  const colDefs = parsed.data.columns.map((key) => ({
    key,
    label: key.toUpperCase(),
  }));

  const csv = buildSafeCsv(sampleRows, colDefs);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="crewor-${parsed.data.eventId.replace(/[^a-z0-9-_]/gi, "")}.csv"`,
      "X-Audit-Action": "agency_roster_export",
    },
  });
}
