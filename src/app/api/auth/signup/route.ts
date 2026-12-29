import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { extractClientIp, getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { getHomeRouteForRole } from "@/lib/auth/session";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";
import { normalizeIndianPhone, signUpSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const allowed = await checkAuthRateLimit({
      action: "signup",
      identifier: ip,
      windowSeconds: 60,
      maxAttempts: 10,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Please check your registration details.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const siteUrl = getSiteUrl(request);
    const expectedHostname = (() => {
      try {
        return new URL(siteUrl).hostname;
      } catch {
        return undefined;
      }
    })();

    const turnstile = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      remoteIp: ip,
      expectedAction: "signup",
      expectedHostname,
    });
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 });
    }

    const supabase = await createClient();
    const safeNext = sanitizeNextPath(parsed.data.next);
    const homeRoute = getHomeRouteForRole(parsed.data.role);
    const destination = safeNext ?? homeRoute;

    // Email signups already collect role, 18+ DOB, and city, so callback goes straight to destination.
    const callbackUrl = new URL("/auth/callback", siteUrl);
    callbackUrl.searchParams.set("next", destination);

    const normalizedPhone = parsed.data.phone ? normalizeIndianPhone(parsed.data.phone) : null;

    const effectiveCity =
      parsed.data.role === "agency"
        ? parsed.data.city || parsed.data.orgCity
        : parsed.data.city;

    const metadata: Record<string, string> = {
      full_name: parsed.data.fullName,
      role: parsed.data.role,
      city: effectiveCity,
    };
    if (parsed.data.role === "worker" && parsed.data.dob) {
      metadata.dob = parsed.data.dob;
    }
    if (normalizedPhone) metadata.phone = normalizedPhone;
    if (parsed.data.role === "agency") {
      metadata.org_name = parsed.data.orgName;
      metadata.org_city = parsed.data.orgCity;
    }

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: callbackUrl.toString(),
        data: metadata,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already registered") || msg.includes("already exists")) {
        return NextResponse.json(
          { error: "An account with this email already exists. Try signing in instead." },
          { status: 409 }
        );
      }
      if (msg.includes("rate limit") || error.status === 429) {
        return NextResponse.json(
          { error: "Too many email requests. Please wait a bit before trying again." },
          { status: 429 }
        );
      }
      if (msg.includes("password")) {
        return NextResponse.json(
          { error: "Choose a stronger password meeting all requirements." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Unable to create your account right now. Please try again." },
        { status: 400 }
      );
    }

    // Supabase returns an empty identities array when email confirmation is on and the email already exists.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Try signing in or resetting your password." },
        { status: 409 }
      );
    }

    if (data.session) {
      return NextResponse.json({
        ok: true,
        requiresEmailVerification: false,
        redirectTo: destination,
        message: "Account created! Taking you in now.",
      });
    }

    return NextResponse.json({
      ok: true,
      requiresEmailVerification: true,
      message: "Check your email to verify your account — you'll go straight in once confirmed.",
    });
  } catch {
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
