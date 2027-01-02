import { notFound, redirect } from "next/navigation";
import {
  EventOperationsClient,
  type EventAppStatus,
  type EventApplicantItem,
  type EventBenefitItem,
} from "@/components/agency/event-operations-client";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import { isContactRevealStatus, resolveCardContact } from "@/lib/profile/contact-reveal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapDbAppStatus(status: string): EventAppStatus {
  // DB enum stores agency acceptance as 'selected' (or legacy 'confirmed')
  if (status === "selected" || status === "confirmed" || status === "accepted") {
    return "accepted";
  }
  if (
    status === "shortlisted" ||
    status === "waitlisted" ||
    status === "rejected"
  ) {
    return status;
  }
  return "applied";
}

export default async function AgencyEventOperationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getAppSession();
  const { id } = await params;
  const { tab } = await searchParams;

  if (!session) {
    redirect(`/login?next=/agency/events/${encodeURIComponent(id)}`);
  }

  const initialTab =
    tab === "tasks" || tab === "benefits" || tab === "payments" ? tab : "applications";

  // 1. Check demo event first when ID is not a UUID
  if (!UUID_RE.test(id)) {
    const demo = DEMO_EVENTS.find((e) => e.id === id);
    if (!demo) notFound();

    const defaultPayInr = demo.payAmountInr ?? 0;
    const demoApplicants: EventApplicantItem[] = [
      {
        id: `${demo.id}-app-1`,
        workerId: "w-1",
        name: "Arjun Nair",
        city: demo.city,
        roleTitle: demo.roleTitle,
        bio: "Experienced hospitality & stage runner across weddings, expos, and corporate summits.",
        avatarUrl: null,
        skills: ["Hospitality", "Registration Desk", "Stage Runner"],
        languages: "English, Tamil",
        languagesList: ["English", "Tamil"],
        ageVerified: true,
        eventsCount: 12,
        hoursCount: 84,
        reliabilityLabel: "★ 4.9",
        experience: "2 yrs events",
        status: "accepted",
        phoneConsented: true,
        agreedPayInr: defaultPayInr,
        contact: resolveCardContact({
          status: "accepted",
          phone: "+919840012345",
          email: "arjun.nair@crewor.in",
        }),
      },
      {
        id: `${demo.id}-app-2`,
        workerId: "w-2",
        name: "Priya Menon",
        city: demo.city,
        roleTitle: demo.roleTitle,
        bio: "Guest check-in and VIP desk coordinator. Calm under pressure and punctual.",
        avatarUrl: null,
        skills: ["Registration Desk", "Ushering"],
        languages: "English, Hindi, Tamil",
        languagesList: ["English", "Hindi", "Tamil"],
        ageVerified: true,
        eventsCount: 7,
        hoursCount: 42,
        reliabilityLabel: "★ 4.8",
        experience: "1 yr hospitality",
        status: "accepted",
        phoneConsented: true,
        agreedPayInr: defaultPayInr,
        contact: resolveCardContact({
          status: "accepted",
          phone: "+919840067890",
          email: "priya.menon@crewor.in",
        }),
      },
      {
        id: `${demo.id}-app-3`,
        workerId: "w-3",
        name: "Karthik Raja",
        city: demo.city,
        roleTitle: demo.roleTitle,
        bio: "College volunteer looking for weekend concerts, sports, and tech conferences.",
        avatarUrl: null,
        skills: ["Crowd Control", "Logistics"],
        languages: "Tamil, English",
        languagesList: ["Tamil", "English"],
        ageVerified: true,
        eventsCount: 2,
        hoursCount: 12,
        reliabilityLabel: "Verified",
        experience: "Fresher",
        status: "applied",
        phoneConsented: false,
        agreedPayInr: defaultPayInr,
        contact: resolveCardContact({
          status: "applied",
        }),
      },
    ];

    const demoBenefits: EventBenefitItem[] = demo.benefits.map((label, idx) => ({
      id: `${demo.id}-ben-${idx}`,
      label,
      quantity: demo.headcount,
      distributed: 0,
    }));

    return (
      <EventOperationsClient
        eventId={demo.id}
        eventTitle={demo.title}
        city={demo.city}
        dateLabel={demo.dateLabel}
        statusLabel="Live"
        headcount={demo.headcount}
        defaultPayInr={defaultPayInr}
        initialApplicants={demoApplicants}
        initialBenefits={demoBenefits}
        initialTab={initialTab}
      />
    );
  }

  // 2. Real Supabase event (org-scoped via RLS)
  const supabase = await createClient();
  const { data: evt } = await supabase
    .from("events")
    .select(
      "id, org_id, title, city, status, created_at, positions(title, headcount, pay_amount_inr), benefits(id, label)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!evt) notFound();

  const positions = Array.isArray(evt.positions) ? evt.positions : [];
  const primaryPos = positions[0] as
    | { title?: string; headcount?: number; pay_amount_inr?: number | null }
    | undefined;
  const headcount = positions.reduce(
    (sum: number, p: { headcount?: number | null }) => sum + (Number(p?.headcount) || 0),
    0
  ) || 10;
  const defaultPayInr = Number(primaryPos?.pay_amount_inr ?? 0);

  // Fetch applicant profiles using exact column names (display_name, NOT full_name).
  const appsRes = await supabase
    .from("applications")
    .select(
      "id, worker_id, status, profiles(display_name, city, bio, skills, languages, avatar_url, age_confirmed_at)"
    )
    .eq("event_id", id)
    .order("created_at", { ascending: false });

  type ProfileRow = {
    display_name?: string | null;
    city?: string | null;
    bio?: string | null;
    skills?: string[] | null;
    languages?: string[] | null;
    avatar_url?: string | null;
    age_confirmed_at?: string | null;
  };

  let appRows = (appsRes.data ?? []) as Array<{
    id: string;
    worker_id: string;
    status: string;
    profiles: ProfileRow | ProfileRow[] | null;
  }>;

  // Graceful fallback if the additive profile card migration has not been run yet.
  if (appsRes.error) {
    const fallbackRes = await supabase
      .from("applications")
      .select(
        "id, worker_id, status, profiles(display_name, city, skills, avatar_url, age_confirmed_at)"
      )
      .eq("event_id", id)
      .order("created_at", { ascending: false });
    appRows = (fallbackRes.data ?? []) as typeof appRows;
  }

  const workerIds = Array.from(new Set(appRows.map((row) => String(row.worker_id))));

  // Verify org staff membership before consulting server-only contact reveal helper.
  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", session.userId)
    .eq("org_id", evt.org_id)
    .maybeSingle();

  const canRevealConsented = Boolean(
    membership &&
      ["owner", "recruiter", "event_manager", "organiser", "team_leader"].includes(
        String(membership.role)
      )
  );

  // Fetch attendance stats, dynamic application answers & selection-gated contact details on the server only.
  const attendanceCounts = new Map<string, number>();
  const revealedContacts = new Map<string, { phone: string | null; email: string | null }>();
  const answersByApp = new Map<
    string,
    Array<{ fieldKey: string; label: string; value: string; images?: string[] }>
  >();

  if (appRows.length > 0 && canRevealConsented) {
    try {
      const admin = createAdminClient();
      const appIds = appRows.map((row) => String(row.id));
      const [{ data: attRows }, { data: contactRows }, { data: ansRows }] = await Promise.all([
        admin.from("attendance").select("worker_id").in("worker_id", workerIds),
        admin
          .from("profile_contacts")
          .select("user_id, phone")
          .in("user_id", workerIds),
        admin
          .from("application_answers")
          .select("application_id, field_key, field_label, answer_value")
          .in("application_id", appIds),
      ]);

      for (const ans of ansRows ?? []) {
        const aid = String(ans.application_id);
        const list = answersByApp.get(aid) ?? [];
        const raw = ans.answer_value;
        const isImgUrl = (s: unknown): s is string =>
          typeof s === "string" &&
          (s.startsWith("https://") ||
            s.startsWith("http://") ||
            s.startsWith("data:image/"));
        const images = Array.isArray(raw)
          ? raw.filter(isImgUrl)
          : isImgUrl(raw)
          ? [raw]
          : [];
        const formatted =
          images.length > 0
            ? `${images.length} photo(s)`
            : raw === true
            ? "Yes"
            : raw === false
            ? "No"
            : Array.isArray(raw)
            ? raw.length > 0
              ? raw.join(", ")
              : "—"
            : raw !== null && raw !== undefined && raw !== ""
            ? String(raw)
            : "—";
        list.push({
          fieldKey: String(ans.field_key),
          label: String(ans.field_label),
          value: formatted,
          images: images.length > 0 ? images : undefined,
        });
        answersByApp.set(aid, list);
      }

      for (const att of attRows ?? []) {
        const wid = String(att.worker_id);
        attendanceCounts.set(wid, (attendanceCounts.get(wid) ?? 0) + 1);
      }

      const phoneByUser = new Map<string, string | null>();
      for (const c of contactRows ?? []) {
        phoneByUser.set(String(c.user_id), c.phone ? String(c.phone) : null);
      }

      // Only look up & include auth email and phone for applicants who are selected.
      for (const row of appRows) {
        const wid = String(row.worker_id);
        if (isContactRevealStatus(String(row.status)) && !revealedContacts.has(wid)) {
          const { data: authUser } = await admin.auth.admin.getUserById(wid);
          revealedContacts.set(wid, {
            phone: phoneByUser.get(wid) ?? null,
            email: authUser?.user?.email ?? null,
          });
        }
      }
    } catch {
      // Never leak contact data if server lookup fails.
    }
  }

  const initialApplicants: EventApplicantItem[] = appRows.map((row) => {
    const p = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const workerId = String(row.worker_id);
    const mappedStatus = mapDbAppStatus(String(row.status));
    const skills = Array.isArray(p?.skills) ? p.skills.filter(Boolean) : [];
    const languagesList = Array.isArray(p?.languages) ? p.languages.filter(Boolean) : [];
    const eventsCount = attendanceCounts.get(workerId) ?? 0;
    const serverContact = revealedContacts.get(workerId);

    return {
      id: String(row.id),
      workerId,
      name: p?.display_name || "Volunteer",
      city: p?.city || evt.city,
      roleTitle: primaryPos?.title || "Crew",
      bio: p?.bio ?? null,
      avatarUrl: p?.avatar_url ?? null,
      skills,
      languages: languagesList.length > 0 ? languagesList.join(", ") : "—",
      languagesList,
      ageVerified: Boolean(p?.age_confirmed_at),
      eventsCount,
      hoursCount: eventsCount * 6,
      reliabilityLabel: eventsCount > 0 ? "Verified" : "New",
      experience: skills.length > 0 ? skills.slice(0, 2).join(", ") : "Volunteer",
      status: mappedStatus,
      phoneConsented: isContactRevealStatus(mappedStatus),
      agreedPayInr: defaultPayInr,
      contact: resolveCardContact({
        status: mappedStatus,
        phone: serverContact?.phone ?? null,
        email: serverContact?.email ?? null,
      }),
      answers: answersByApp.get(String(row.id)) ?? [],
    };
  });

  const initialBenefits: EventBenefitItem[] = (
    Array.isArray(evt.benefits) ? evt.benefits : []
  ).map((b: { id: string; label: string }) => ({
    id: String(b.id),
    label: String(b.label),
    quantity: headcount,
    distributed: 0,
  }));

  const dateLabel = new Date(evt.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <EventOperationsClient
      eventId={String(evt.id)}
      eventTitle={String(evt.title)}
      city={String(evt.city)}
      dateLabel={dateLabel}
      statusLabel={String(evt.status)}
      headcount={headcount}
      defaultPayInr={defaultPayInr}
      initialApplicants={initialApplicants}
      initialBenefits={initialBenefits}
      initialTab={initialTab}
    />
  );
}
