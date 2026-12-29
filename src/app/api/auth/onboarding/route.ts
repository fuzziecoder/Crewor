import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  getAppSession,
  getHomeRouteForRole,
  sanitizeNextPath,
  type AppSession,
} from "@/lib/auth/session";
import { containsAadhaarLikeNumber, isAtLeast18 } from "@/lib/validation/auth";

const onboardingSchema = z
  .object({
    role: z.enum(["worker", "agency"]),
    name: z
      .string()
      .trim()
      .min(2, "Enter your name")
      .max(80)
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    dob: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth")
      .refine((v) => isAtLeast18(v), "You must be 18 or older to use Crewor"),
    city: z.string().trim().min(2, "Enter your city").max(60),
    orgName: z.string().trim().max(120).optional(),
    orgCity: z.string().trim().max(60).optional(),
    next: z.string().optional(),
  })
  .refine(
    (v) => v.role !== "agency" || ((v.orgName?.length ?? 0) >= 2 && (v.orgCity?.length ?? 0) >= 2),
    {
      message: "Enter organisation name and city to hire a crew",
      path: ["orgName"],
    }
  );

export async function POST(request: Request) {
  const existing = await getAppSession();
  if (!existing) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check your details." },
        { status: 400 }
      );
    }

    const updated: AppSession = {
      ...existing,
      role: parsed.data.role,
      onboarded: true,
      name: parsed.data.name,
      dob: parsed.data.dob,
      city: parsed.data.city,
      orgName: parsed.data.role === "agency" ? parsed.data.orgName : undefined,
      orgCity: parsed.data.role === "agency" ? parsed.data.orgCity : undefined,
    };

    const nextSafe = sanitizeNextPath(parsed.data.next);
    const redirectTo = nextSafe ?? getHomeRouteForRole(updated.role);

    const response = NextResponse.json({ session: updated, redirectTo });
    response.cookies.set(SESSION_COOKIE_NAME, encodeURIComponent(JSON.stringify(updated)), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Could not save profile." }, { status: 500 });
  }
}
