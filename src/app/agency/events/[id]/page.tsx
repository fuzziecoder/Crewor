import { notFound, redirect } from "next/navigation";
import {
  EventOperationsClient,
  type EventAppStatus,
  type EventApplicantItem,
  type EventBenefitItem,
} from "@/components/agency/event-operations-client";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapDbAppStatus(status: string): EventAppStatus {
  if (
    status === "shortlisted" ||
    status === "selected" ||
    status === "accepted" ||
    status === "waitlisted" ||
    status === "rejected"
  ) {
    return status;
  }
  if (status === "confirmed") return "accepted";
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
        languages: "English, Tamil",
        experience: "2 yrs events",
        status: "accepted",
        phoneConsented: true,
        agreedPayInr: defaultPayInr,
      },
      {
        id: `${demo.id}-app-2`,
        workerId: "w-2",
        name: "Priya Menon",
        city: demo.city,
        roleTitle: demo.roleTitle,
        languages: "English, Hindi, Tamil",
        experience: "1 yr hospitality",
        status: "accepted",
        phoneConsented: true,
        agreedPayInr: defaultPayInr,
      },
      {
        id: `${demo.id}-app-3`,
        workerId: "w-3",
        name: "Karthik Raja",
        city: demo.city,
        roleTitle: demo.roleTitle,
        languages: "Tamil, English",
        experience: "Fresher",
        status: "applied",
        phoneConsented: false,
        agreedPayInr: defaultPayInr,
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
      "id, title, city, status, created_at, positions(title, headcount, pay_amount_inr), benefits(id, label)"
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

  const { data: appRows } = await supabase
    .from("applications")
    .select(
      "id, worker_id, status, profiles(full_name, city, skills, phone_share_consent)"
    )
    .eq("event_id", id)
    .order("created_at", { ascending: false });

  const initialApplicants: EventApplicantItem[] = (appRows ?? []).map((row) => {
    const rawProfile = row.profiles as
      | { full_name?: string | null; city?: string | null; skills?: string[] | null; phone_share_consent?: boolean | null }
      | Array<{ full_name?: string | null; city?: string | null; skills?: string[] | null; phone_share_consent?: boolean | null }>
      | null;
    const p = Array.isArray(rawProfile) ? rawProfile[0] : rawProfile;
    return {
      id: String(row.id),
      workerId: String(row.worker_id),
      name: p?.full_name || "Volunteer",
      city: p?.city || evt.city,
      roleTitle: primaryPos?.title || "Crew",
      languages: "—",
      experience: Array.isArray(p?.skills) && p.skills.length > 0 ? p.skills.slice(0, 2).join(", ") : "Volunteer",
      status: mapDbAppStatus(String(row.status)),
      phoneConsented: Boolean(p?.phone_share_consent),
      agreedPayInr: defaultPayInr,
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
