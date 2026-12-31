import { NextResponse } from "next/server";
import { z } from "zod";
import { DEFAULT_FEATURE_FLAGS } from "@/lib/config/features";
import { getAppSession } from "@/lib/auth/session";

const toggleSchema = z.object({
  key: z.enum(["community_ngo", "community_for_cause", "licensed_payments"]),
  enabled: z.boolean(),
});

export async function GET() {
  return NextResponse.json({ flags: DEFAULT_FEATURE_FLAGS });
}

export async function PATCH(request: Request) {
  const session = await getAppSession();
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feature flag payload." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, updated: parsed.data });
}
