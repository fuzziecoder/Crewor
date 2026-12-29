import { createClient } from "@/lib/supabase/server";
import type { OrgRole, Profile } from "@/types/database";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return (data as Profile | null) ?? null;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }
  return user;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || !profile.is_admin) {
    throw new Error("FORBIDDEN_ADMIN_ONLY");
  }
  return profile;
}

export async function requireOrgRole(orgId: string, allowedRoles: OrgRole[]) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select("role")
    .eq("org_id", orgId)
    .eq("user_id", user.id)
    .maybeSingle();

  const role = data?.role as OrgRole | undefined;
  if (!role || !allowedRoles.includes(role)) {
    throw new Error("FORBIDDEN_ORG_ROLE");
  }
  return { user, role };
}
