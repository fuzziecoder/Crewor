import { NextResponse } from "next/server";

/**
 * Legacy mock login endpoint disabled for security.
 * Authentication now runs strictly through Supabase Auth (`/api/auth/signin`, `/api/auth/signup`).
 */
export async function POST() {
  return NextResponse.json(
    { error: "Use /api/auth/signin or /api/auth/signup." },
    { status: 410 }
  );
}
