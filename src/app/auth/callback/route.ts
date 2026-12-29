import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { getHomeRouteForRole, type AppRole } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const siteUrl = getSiteUrl(request);

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const oauthError = searchParams.get("error");
  const oauthErrorDesc = searchParams.get("error_description");
  const rawNext = searchParams.get("next");

  if (oauthError) {
    const reason =
      oauthError === "access_denied" ||
      oauthErrorDesc?.toLowerCase().includes("cancel")
        ? "oauth_cancelled"
        : "oauth_failed";
    return NextResponse.redirect(new URL(`/signin?error=${reason}`, siteUrl));
  }

  try {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(new URL("/signin?error=callback_failed", siteUrl));
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (error) {
        const errCode = type === "recovery" ? "recovery_expired" : "verification_expired";
        return NextResponse.redirect(new URL(`/signin?error=${errCode}`, siteUrl));
      }
    } else {
      return NextResponse.redirect(new URL("/signin?error=missing_code", siteUrl));
    }

    // Explicit password recovery flow goes straight to /reset-password
    if (rawNext === "/reset-password" || type === "recovery") {
      return NextResponse.redirect(new URL("/reset-password", siteUrl));
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(new URL("/signin?error=session_failed", siteUrl));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("dob, city, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/signin?error=account_disabled", siteUrl));
    }

    const safeNext = sanitizeNextPath(rawNext);
    const { data: memberships } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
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

    if (!onboarded) {
      const target = safeNext
        ? `/onboarding?next=${encodeURIComponent(safeNext)}`
        : "/onboarding";
      return NextResponse.redirect(new URL(target, siteUrl));
    }

    if (safeNext) {
      return NextResponse.redirect(new URL(safeNext, siteUrl));
    }

    return NextResponse.redirect(new URL(getHomeRouteForRole(role), siteUrl));
  } catch {
    return NextResponse.redirect(new URL("/signin?error=callback_failed", siteUrl));
  }
}
