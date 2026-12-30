import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { getHomeRouteForRole, type AppRole } from "@/lib/auth/session";
import { containsAadhaarLikeNumber, isAtLeast18 } from "@/lib/validation/auth";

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

    let { data: profile } = await supabase
      .from("profiles")
      .select("dob, city, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/signin?error=account_disabled", siteUrl));
    }

    // Backfill profile from validated signup metadata if the DB trigger hadn't populated dob/city yet
    // (e.g. account created before running the latest migration). Never trusts metadata for admin/status.
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const metaCity = typeof meta.city === "string" ? meta.city.trim() : "";
    const metaDob = typeof meta.dob === "string" ? meta.dob.trim() : "";
    const metaName =
      typeof meta.full_name === "string" && meta.full_name.trim().length >= 2
        ? meta.full_name.trim()
        : typeof meta.name === "string" && meta.name.trim().length >= 2
        ? meta.name.trim()
        : user.email?.split("@")[0] ?? "Crewor User";
    const metaRole = meta.role === "agency" ? "agency" : "worker";
    const metaOrgName = typeof meta.org_name === "string" ? meta.org_name.trim() : "";
    const metaOrgCity = typeof meta.org_city === "string" ? meta.org_city.trim() : "";

    const validMetaCity = metaCity.length >= 2 && !containsAadhaarLikeNumber(metaCity) ? metaCity.slice(0, 60) : null;
    const validMetaDob =
      metaRole === "worker" && /^\d{4}-\d{2}-\d{2}$/.test(metaDob) && isAtLeast18(metaDob)
        ? metaDob
        : null;

    if ((!profile || !profile.city || (metaRole === "worker" && !profile.dob)) && validMetaCity) {
      const safeDisplayName =
        metaName.length >= 2 && !containsAadhaarLikeNumber(metaName)
          ? metaName.slice(0, 80)
          : "Crewor User";

      const upsertPayload: {
        id: string;
        display_name: string;
        city: string;
        dob?: string;
        age_confirmed_at?: string;
      } = {
        id: user.id,
        display_name: safeDisplayName,
        city: validMetaCity,
      };
      if (validMetaDob) {
        upsertPayload.dob = validMetaDob;
        upsertPayload.age_confirmed_at = new Date().toISOString();
      }

      const { error: upsertError } = await supabase
        .from("profiles")
        .upsert(upsertPayload, { onConflict: "id" });

      if (!upsertError) {
        const refreshed = await supabase
          .from("profiles")
          .select("dob, city, is_active")
          .eq("id", user.id)
          .maybeSingle();
        profile = refreshed.data;
      }
    }

    const safeNext = sanitizeNextPath(rawNext);
    let { data: memberships } = await supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
      .limit(5);

    if (
      metaRole === "agency" &&
      (!memberships || memberships.length === 0) &&
      metaOrgName.length >= 2 &&
      metaOrgCity.length >= 2 &&
      !containsAadhaarLikeNumber(metaOrgName)
    ) {
      const { error: orgErr } = await supabase.from("organisations").insert({
        name: metaOrgName.slice(0, 120),
        city: metaOrgCity.slice(0, 60),
        status: "pending",
        created_by: user.id,
      });
      if (!orgErr) {
        const refreshedMemberships = await supabase
          .from("memberships")
          .select("role")
          .eq("user_id", user.id)
          .limit(5);
        memberships = refreshedMemberships.data;
      }
    }

    let role: AppRole = "worker";
    if (memberships?.some((m) => ["owner", "recruiter", "event_manager", "organiser"].includes(String(m.role)))) {
      role = "agency";
    } else if (memberships?.some((m) => m.role === "team_leader")) {
      role = "team_leader";
    }

    const onboarded = Boolean(
      profile?.city && (profile?.dob || role === "agency" || role === "team_leader")
    );

    const isGoogleAuth = user.app_metadata?.provider === "google";

    // Google OAuth users who haven't completed onboarding go straight to /onboarding
    // to choose Find work / Hire a crew and confirm their details.
    if (isGoogleAuth && !onboarded) {
      const target = safeNext
        ? `/onboarding?next=${encodeURIComponent(safeNext)}`
        : "/onboarding";
      return NextResponse.redirect(new URL(target, siteUrl));
    }

    if (safeNext) {
      return NextResponse.redirect(new URL(safeNext, siteUrl));
    }

    // Email confirmation signups go straight to /events (or /agency for hiring accounts).
    const emailDestination = role !== "worker" ? getHomeRouteForRole(role) : getHomeRouteForRole(metaRole);
    return NextResponse.redirect(new URL(emailDestination, siteUrl));
  } catch {
    return NextResponse.redirect(new URL("/signin?error=callback_failed", siteUrl));
  }
}
