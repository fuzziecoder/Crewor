import { redirect } from "next/navigation";
import { ProfileClient, type ProfilePageData } from "@/components/profile/profile-client";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { OrgRole, OrgStatus } from "@/types/database";

export default async function ProfilePage() {
  const session = await getAppSession();
  if (!session) redirect("/signin?next=/profile");

  const supabase = await createClient();

  const [
    profileRes,
    { data: contactRow },
    { data: membershipRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, dob, city, bio, skills, languages, avatar_url, age_confirmed_at, created_at")
      .eq("id", session.userId)
      .maybeSingle(),
    supabase
      .from("profile_contacts")
      .select("phone, phone_share_consent")
      .eq("user_id", session.userId)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("org_id, role, organisations(id, name, city, status, verified_at)")
      .eq("user_id", session.userId)
      .limit(5),
  ]);

  // Graceful fallback if the additive profile card migration has not been run yet.
  let profileRow = profileRes.data as {
    display_name?: string | null;
    dob?: string | null;
    city?: string | null;
    bio?: string | null;
    skills?: string[] | null;
    languages?: string[] | null;
    avatar_url?: string | null;
    age_confirmed_at?: string | null;
    created_at?: string | null;
  } | null;

  if (profileRes.error) {
    const fallbackRes = await supabase
      .from("profiles")
      .select("display_name, dob, city, skills, avatar_url, age_confirmed_at, created_at")
      .eq("id", session.userId)
      .maybeSingle();
    profileRow = fallbackRes.data ?? null;
  }

  const activeMembership =
    membershipRows?.find((m) =>
      ["owner", "recruiter", "event_manager", "organiser"].includes(String(m.role))
    ) ?? membershipRows?.[0];

  const rawOrg = activeMembership?.organisations as
    | { id: string; name: string; city: string; status: OrgStatus; verified_at: string | null }
    | Array<{ id: string; name: string; city: string; status: OrgStatus; verified_at: string | null }>
    | null
    | undefined;
  const org = Array.isArray(rawOrg) ? rawOrg[0] : rawOrg ?? null;

  let stats: ProfilePageData["stats"] = {
    first: { label: "Applied", value: 0 },
    second: { label: "Attended", value: 0 },
    third: { label: "Certificates", value: 0 },
  };

  if (session.role === "agency" && org?.id) {
    const [eventsRes, assignmentsRes, incidentsRes] = await Promise.all([
      supabase
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("org_id", org.id),
      supabase
        .from("assignments")
        .select("id", { count: "exact", head: true }),
      supabase
        .from("incidents")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
    ]);

    stats = {
      first: { label: "Events", value: eventsRes.count ?? 0 },
      second: { label: "Confirmed", value: assignmentsRes.count ?? 0 },
      third: { label: "Open issues", value: incidentsRes.count ?? 0 },
    };
  } else if (session.role === "team_leader") {
    const [assignmentsRes, attendanceRes, incidentsRes] = await Promise.all([
      supabase.from("assignments").select("id", { count: "exact", head: true }),
      supabase.from("attendance").select("id", { count: "exact", head: true }),
      supabase.from("incidents").select("id", { count: "exact", head: true }).eq("status", "open"),
    ]);

    stats = {
      first: { label: "Crew", value: assignmentsRes.count ?? 0 },
      second: { label: "Checked in", value: attendanceRes.count ?? 0 },
      third: { label: "Open issues", value: incidentsRes.count ?? 0 },
    };
  } else {
    const [appsRes, attendanceRes, certsRes] = await Promise.all([
      supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("worker_id", session.userId),
      supabase
        .from("attendance")
        .select("id", { count: "exact", head: true })
        .eq("worker_id", session.userId),
      supabase
        .from("certificates")
        .select("id", { count: "exact", head: true })
        .eq("worker_id", session.userId),
    ]);

    stats = {
      first: { label: "Applied", value: appsRes.count ?? 0 },
      second: { label: "Attended", value: attendanceRes.count ?? 0 },
      third: { label: "Certificates", value: certsRes.count ?? 0 },
    };
  }

  const data: ProfilePageData = {
    displayName: profileRow?.display_name ?? session.name ?? "",
    email: session.email,
    city: profileRow?.city ?? session.city ?? "",
    dob: profileRow?.dob ?? "",
    bio: profileRow?.bio ?? "",
    skills: Array.isArray(profileRow?.skills) ? (profileRow.skills as string[]) : [],
    languages: Array.isArray(profileRow?.languages) ? (profileRow.languages as string[]) : [],
    avatarUrl: profileRow?.avatar_url ?? session.avatarUrl ?? null,
    ageVerified: Boolean(profileRow?.age_confirmed_at || profileRow?.dob),
    createdAt: profileRow?.created_at ?? null,
    phone: contactRow?.phone ?? "",
    phoneShareConsent: Boolean(contactRow?.phone_share_consent),
    org: org
      ? {
          id: org.id,
          name: org.name,
          city: org.city,
          status: org.status,
          verifiedAt: org.verified_at,
          memberRole: (activeMembership?.role as OrgRole) ?? "owner",
        }
      : null,
    stats,
  };

  return <ProfileClient session={session} initialData={data} />;
}
