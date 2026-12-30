import { NextResponse } from "next/server";
import { getAppSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAppSession();
  return NextResponse.json(
    {
      role: session?.role ?? null,
      city: session?.city ?? null,
      isAdmin: Boolean(session?.isAdmin),
      authenticated: Boolean(session),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
