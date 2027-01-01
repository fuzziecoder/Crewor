import { createClient } from "@/lib/supabase/server";
import { isAllowedAdminEmail } from "@/lib/auth/admin";
import { sanitizeNextPath as sanitizeSafePath } from "@/lib/auth/redirects";

export type AppRole = "worker" | "agency" | "team_leader";

export interface AppSession {
  userId: string;
  email: string;
  role: AppRole;
  isAdmin: boolean;
  onboarded: boolean;
  name?: string;
  dob?: string;
  city?: string;
  avatarUrl?: string;
  orgName?: string;
  orgCity?: string;
}

export const SESSION_COOKIE_NAME = "crewor_session";

export function getHomeRouteForRole(role: AppRole): string {
  if (role === "agency") return "/agency";
  if (role === "team_leader") return "/leader/team";
  return "/events";
}

export const sanitizeNextPath = sanitizeSafePath;

/**
 * Legacy pure parser kept for unit-test compatibility; runtime auth exclusively uses Supabase getUser().
 */
export function parseSessionCookie(raw: string | undefined): AppSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<AppSession>;
    if (!parsed.userId || !parsed.email) return null;
    const role: AppRole =
      parsed.role === "agency" || parsed.role === "team_leader" ? parsed.role : "worker";
    return {
      userId: String(parsed.userId),
      email: String(parsed.email),
      role,
      isAdmin: Boolean(parsed.isAdmin),
      onboarded: Boolean(parsed.onboarded),
      name: parsed.name ? String(parsed.name) : undefined,
      dob: parsed.dob ? String(parsed.dob) : undefined,
      city: parsed.city ? String(parsed.city) : undefined,
      avatarUrl: parsed.avatarUrl ? String(parsed.avatarUrl) : undefined,
      orgName: parsed.orgName ? String(parsed.orgName) : undefined,
      orgCity: parsed.orgCity ? String(parsed.orgCity) : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the authenticated session from Supabase Auth (`getUser()` verifies JWT server-side),
 * enriched with `public.profiles` and `public.memberships` queried in parallel.
 * Never trusts client-provided roles or unsigned cookies.
 */
export async function getAppSession(): Promise<AppSession | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return null;
    }

    const [{ data: profile }, { data: memberships }] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, dob, city, avatar_url, is_admin, is_active")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("memberships")
        .select("role, organisations(name, city)")
        .eq("user_id", user.id)
        .limit(5),
    ]);

    // Respect server-controlled account deactivation
    if (profile && profile.is_active === false) {
      return null;
    }

    let role: AppRole = "worker";
    let orgName: string | undefined;
    let orgCity: string | undefined;

    if (memberships && memberships.length > 0) {
      const hasAgencyRole = memberships.find((m) =>
        ["owner", "recruiter", "event_manager", "organiser"].includes(String(m.role))
      );
      const hasLeaderRole = memberships.find((m) => m.role === "team_leader");
      const chosen = hasAgencyRole ?? hasLeaderRole ?? memberships[0];

      if (hasAgencyRole) {
        role = "agency";
      } else if (hasLeaderRole) {
        role = "team_leader";
      }

      const rawOrg = chosen?.organisations as
        | { name?: string; city?: string }
        | Array<{ name?: string; city?: string }>
        | null
        | undefined;
      const org = Array.isArray(rawOrg) ? rawOrg[0] : rawOrg;
      if (org?.name) orgName = org.name;
      if (org?.city) orgCity = org.city;
    }

    const fallbackName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : undefined;

    const onboarded = Boolean(
      profile?.city && (profile?.dob || role === "agency" || role === "team_leader")
    );

    return {
      userId: user.id,
      email: user.email,
      role,
      // Strict defense-in-depth: platform admin access is restricted exclusively
      // to creworadmin@gmail.com (verified email) AND profile.is_admin = true.
      isAdmin:
        Boolean(profile?.is_admin) &&
        isAllowedAdminEmail(user.email, user.email_confirmed_at ?? null),
      onboarded,
      name: profile?.display_name ?? fallbackName,
      dob: profile?.dob ?? undefined,
      city: profile?.city ?? undefined,
      avatarUrl: profile?.avatar_url ?? undefined,
      orgName,
      orgCity,
    };
  } catch {
    return null;
  }
}
