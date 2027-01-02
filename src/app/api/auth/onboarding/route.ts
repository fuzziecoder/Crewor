import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { getHomeRouteForRole } from "@/lib/auth/session";
import {
  sendWelcomeOrganisationEmail,
  sendWelcomeVolunteerEmail,
} from "@/lib/email/notifications";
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
    dob: z.string().trim().optional().default(""),
    city: z.string().trim().max(60).optional().default(""),
    orgName: z.string().trim().max(120).optional(),
    orgCity: z.string().trim().max(60).optional(),
    next: z.string().optional(),
  })
  .refine(
    (v) =>
      v.role !== "worker" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(v.dob) && isAtLeast18(v.dob)),
    {
      message: "You must be 18 or older to use Crewor",
      path: ["dob"],
    }
  )
  .refine((v) => v.role !== "worker" || v.city.length >= 2, {
    message: "Enter your city",
    path: ["city"],
  })
  .refine(
    (v) => v.role !== "agency" || ((v.orgName?.length ?? 0) >= 2 && (v.orgCity?.length ?? 0) >= 2),
    {
      message: "Enter organisation name and city to hire a crew",
      path: ["orgName"],
    }
  );

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check your details." },
        { status: 400 }
      );
    }

    const effectiveCity =
      parsed.data.role === "agency"
        ? parsed.data.city || parsed.data.orgCity || ""
        : parsed.data.city;

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: parsed.data.name,
          city: effectiveCity,
          ...(parsed.data.role === "worker" && parsed.data.dob
            ? { dob: parsed.data.dob, age_confirmed_at: new Date().toISOString() }
            : {}),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      if (profileError.code === "42501") {
        return NextResponse.json(
          { error: "Database permissions are missing. Run 202612300001_grant_api_roles_and_optimize.sql in Supabase SQL Editor." },
          { status: 500 }
        );
      }
      if (parsed.data.role === "worker" && profileError.code === "23514") {
        return NextResponse.json(
          { error: "Please confirm a valid date of birth (18+)." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Could not save your profile. Please try again." },
        { status: 400 }
      );
    }

    if (parsed.data.role === "agency" && parsed.data.orgName && parsed.data.orgCity) {
      const { error: orgError } = await supabase.from("organisations").insert({
        name: parsed.data.orgName,
        city: parsed.data.orgCity,
        status: "pending",
        created_by: user.id,
      });

      if (orgError) {
        return NextResponse.json(
          { error: "Profile saved, but could not register your organisation. Try again in Agency setup." },
          { status: 400 }
        );
      }
    }

    const nextSafe = sanitizeNextPath(parsed.data.next);
    const redirectTo = nextSafe ?? getHomeRouteForRole(parsed.data.role);

    if (user.email) {
      const siteUrl = getSiteUrl(request);
      if (parsed.data.role === "agency" && parsed.data.orgName) {
        await sendWelcomeOrganisationEmail({
          to: user.email,
          name: parsed.data.name,
          orgName: parsed.data.orgName,
          agencyUrl: `${siteUrl}/agency`,
          baseUrl: siteUrl,
        });
      } else {
        await sendWelcomeVolunteerEmail({
          to: user.email,
          name: parsed.data.name,
          appUrl: `${siteUrl}/events`,
          baseUrl: siteUrl,
        });
      }
    }

    return NextResponse.json({ ok: true, redirectTo });
  } catch {
    return NextResponse.json({ error: "Could not save profile." }, { status: 500 });
  }
}
