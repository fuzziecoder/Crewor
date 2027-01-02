import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { extractClientIp, getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { SESSION_COOKIE_NAME, getHomeRouteForRole, type AppRole } from "@/lib/auth/session";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";
import { formatUserAgentSummary, sendNewLoginAlertEmail } from "@/lib/email/notifications";
import { signInSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const allowed = await checkAuthRateLimit({
      action: "signin",
      identifier: ip,
      windowSeconds: 60,
      maxAttempts: 12,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Enter a valid email and password." },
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
      expectedAction: "signin",
      expectedHostname,
    });
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      const msg = error?.message.toLowerCase() ?? "";
      if (msg.includes("email not confirmed")) {
        return NextResponse.json(
          { error: "Please verify your email address from the link we sent before signing in." },
          { status: 403 }
        );
      }
      if (msg.includes("rate limit") || error?.status === 429) {
        return NextResponse.json(
          { error: "Too many attempts. Please wait a minute and try again." },
          { status: 429 }
        );
      }
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Check profile status and onboarding completion
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, dob, city, is_active")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "This account has been deactivated. Contact support for help." },
        { status: 403 }
      );
    }

    const { data: memberships } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", data.user.id)
      .limit(5);

    let role: AppRole = "worker";
    if (memberships?.some((m) => ["owner", "recruiter", "event_manager", "organiser"].includes(String(m.role)))) {
      role = "agency";
    } else if (memberships?.some((m) => m.role === "team_leader")) {
      role = "team_leader";
    }

    const onboarded = Boolean(
      profile?.city && (profile?.dob || role === "agency" || role === "team_leader")
    );
    const safeNext = sanitizeNextPath(parsed.data.next);
    const redirectTo = onboarded
      ? (safeNext ?? getHomeRouteForRole(role))
      : safeNext
      ? `/onboarding?next=${encodeURIComponent(safeNext)}`
      : "/onboarding";

    if (data.user.email) {
      await sendNewLoginAlertEmail({
        to: data.user.email,
        name: profile?.display_name || "there",
        device: formatUserAgentSummary(request.headers.get("user-agent")),
        resetUrl: `${siteUrl}/forgot-password`,
        baseUrl: siteUrl,
      });
    }

    const response = NextResponse.json({ ok: true, redirectTo });
    // Clear any legacy demo cookie
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
