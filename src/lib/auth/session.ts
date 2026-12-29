import { cookies } from "next/headers";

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
  orgName?: string;
  orgCity?: string;
}

export const SESSION_COOKIE_NAME = "crewor_session";

export function getHomeRouteForRole(role: AppRole): string {
  if (role === "agency") return "/agency";
  if (role === "team_leader") return "/leader/team";
  return "/events";
}

export function sanitizeNextPath(nextPath: string | null | undefined): string | null {
  if (!nextPath) return null;
  if (!nextPath.startsWith("/") || nextPath.startsWith("//")) return null;
  if (nextPath === "/login" || nextPath === "/onboarding") return null;
  return nextPath;
}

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
      orgName: parsed.orgName ? String(parsed.orgName) : undefined,
      orgCity: parsed.orgCity ? String(parsed.orgCity) : undefined,
    };
  } catch {
    return null;
  }
}

export async function getAppSession(): Promise<AppSession | null> {
  const cookieStore = await cookies();
  return parseSessionCookie(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}
