import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  getHomeRouteForRole,
  parseSessionCookie,
  sanitizeNextPath,
  type AppSession,
} from "@/lib/auth/session";
import { cookies } from "next/headers";

const loginSchema = z.object({
  email: z.string().email().optional(),
  provider: z.enum(["google", "email", "signup"]).default("email"),
  next: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const email =
      parsed.data.email?.trim().toLowerCase() ?? "crew.member@crewor.in";
    const isAdmin = email === "admin@crewor.in";
    const cookieStore = await cookies();
    const existing = parseSessionCookie(cookieStore.get(SESSION_COOKIE_NAME)?.value);

    const session: AppSession =
      existing && existing.email === email
        ? { ...existing, isAdmin: existing.isAdmin || isAdmin }
        : {
            userId: `usr_${email.replace(/[^a-z0-9]/g, "").slice(0, 16)}`,
            email,
            role: "worker",
            isAdmin,
            onboarded: false,
          };

    const nextSafe = sanitizeNextPath(parsed.data.next);
    const redirectTo = session.onboarded
      ? (nextSafe ?? getHomeRouteForRole(session.role))
      : nextSafe
      ? `/onboarding?next=${encodeURIComponent(nextSafe)}`
      : "/onboarding";

    const response = NextResponse.json({ session, redirectTo });
    response.cookies.set(SESSION_COOKIE_NAME, encodeURIComponent(JSON.stringify(session)), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Could not sign in." }, { status: 500 });
  }
}
