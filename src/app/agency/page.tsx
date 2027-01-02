import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { EventStatusControls } from "@/components/agency/event-status-controls";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface AgencyEventCard {
  id: string;
  title: string;
  city: string;
  dateLabel: string;
  confirmedCount: number;
  headcount: number;
  applicationCount: number;
  status: string;
}

export default async function AgencyDashboardPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency");

  const supabase = await createClient();
  let orgEvents: AgencyEventCard[] = [];
  let orgName = session.orgName ?? "Agency Home";
  let orgStatus = "pending";
  let queryError: string | null = null;

  const { data: memberships } = await supabase
    .from("memberships")
    .select("org_id, role, organisations(name, status)")
    .eq("user_id", session.userId)
    .limit(10);

  const ownedOrgIds = (memberships ?? []).map((m) => String(m.org_id)).filter(Boolean);
  const firstRawOrg = memberships?.[0]?.organisations as
    | { name?: string; status?: string }
    | Array<{ name?: string; status?: string }>
    | null
    | undefined;
  const orgObj = Array.isArray(firstRawOrg) ? firstRawOrg[0] : firstRawOrg;
  if (orgObj?.name) orgName = orgObj.name;
  if (orgObj?.status) orgStatus = orgObj.status;

  if (ownedOrgIds.length > 0) {
    // Query across ALL orgs this user belongs to (never silently drop events on join issues)
    let { data: rows, error: rowsErr } = await supabase
      .from("events")
      .select(
        "id, title, city, status, created_at, positions(headcount, confirmed_count), applications(id, status)"
      )
      .in("org_id", ownedOrgIds)
      .order("created_at", { ascending: false });

    // Fallback query without nested applications join if RLS/join returns error
    if (rowsErr) {
      console.error("[agency/dashboard] events join error:", rowsErr.code, rowsErr.message);
      const fallback = await supabase
        .from("events")
        .select("id, title, city, status, created_at, positions(headcount, confirmed_count)")
        .in("org_id", ownedOrgIds)
        .order("created_at", { ascending: false });
      rows = fallback.data as typeof rows;
      rowsErr = fallback.error;
    }

    if (rowsErr) {
      queryError = rowsErr.message;
    }

    orgEvents = (rows ?? []).map((row) => {
      const positions = Array.isArray(row.positions) ? row.positions : [];
      const applications = Array.isArray((row as { applications?: Array<{ status?: string }> }).applications)
        ? ((row as { applications?: Array<{ status?: string }> }).applications ?? [])
        : [];
      const headcount = positions.reduce(
        (sum: number, p: { headcount?: number | null }) => sum + (Number(p?.headcount) || 0),
        0
      );
      const posConfirmed = positions.reduce(
        (sum: number, p: { confirmed_count?: number | null }) => sum + (Number(p?.confirmed_count) || 0),
        0
      );
      const acceptedFromApps = applications.filter(
        (a) => a?.status === "selected" || a?.status === "confirmed" || a?.status === "accepted"
      ).length;
      const confirmedCount = Math.max(posConfirmed, acceptedFromApps);
      return {
        id: String(row.id),
        title: String(row.title),
        city: String(row.city),
        dateLabel: new Date(row.created_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        confirmedCount,
        headcount,
        applicationCount: applications.length,
        status: String(row.status),
      };
    });
  }

  const totalConfirmed = orgEvents.reduce((s, e) => s + e.confirmedCount, 0);
  const totalApplications = orgEvents.reduce((s, e) => s + e.applicationCount, 0);

  return (
    <AppShell
      role="agency"
      title={orgName}
      subtitle={session.orgCity ?? "Agency workspace"}
      rightSlot={
        <div className="flex items-center gap-2">
          <Link
            href="/agency/scan"
            aria-label="Scan volunteer QR pass"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-volt)] px-3 py-1.5 text-[11px] font-semibold text-[var(--surface-obsidian)] transition hover:brightness-95"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M4 12h16" />
            </svg>
            <span>Scan QR</span>
          </Link>
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
          >
            <span>Public feed</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      }
    >
      <Card variant="dark" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Your Agency Overview</p>
          <Badge tone={orgStatus === "verified" ? "mint" : "lime"}>
            {orgStatus === "verified" ? "Verified" : "Pending review"}
          </Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">{orgEvents.length}</p>
            <p className="text-[11px] opacity-75">Your Events</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">{totalApplications}</p>
            <p className="text-[11px] opacity-75">Applications</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">{totalConfirmed}</p>
            <p className="text-[11px] opacity-75">Confirmed</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/agency/events/new"
            className="inline-flex items-center justify-center rounded-full bg-[var(--accent-volt)] px-3.5 py-1.5 text-xs font-medium text-[var(--surface-obsidian)] transition hover:brightness-95"
          >
            + Create event
          </Link>
          <Link
            href="/agency/events"
            className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            View all ({orgEvents.length}) →
          </Link>
        </div>
      </Card>

      {queryError ? (
        <Card variant="paper" className="border-red-200 bg-red-50 py-2.5 text-xs text-red-800">
          Could not load your events: {queryError}
        </Card>
      ) : null}

      {/* Colorful Agency Event Carousel */}
      {orgEvents.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--text-ash)]">Quick manage</p>
            <span className="text-[11px] text-[var(--text-ash)]">Swipe →</span>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {orgEvents.map((evt, idx) => {
              const palette = ["#E6F9D8", "#E9E3FF", "#FFF3C4", "#FCE7F3", "#DBEAFE"];
              const bg = palette[idx % palette.length];
              return (
                <div
                  key={`carousel-${evt.id}`}
                  className="min-w-[260px] snap-start rounded-[22px] p-4 text-[#111315]"
                  style={{ backgroundColor: bg }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 font-display text-sm font-medium">{evt.title}</h3>
                      <p className="mt-0.5 text-[11px] text-[#4B5563]">
                        {evt.city} · {evt.applicationCount} applied
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium">
                      {evt.status === "published" ? "Live" : evt.status}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#111315]/80">
                      {evt.confirmedCount}/{evt.headcount} accepted
                    </span>
                    <Link
                      href={`/agency/events/${evt.id}`}
                      className="rounded-full bg-[#111315] px-3.5 py-1.5 text-[11px] font-medium text-white"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--text-ash)]">
          Showing only events created by your agency ({orgEvents.length}).
        </p>

        {orgEvents.length === 0 ? (
          <EmptyState
            title="No events posted yet"
            description="Create your first event to start receiving volunteer applications inside your private agency workspace."
            action={
              <Link
                href="/agency/events/new"
                className="inline-flex items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)]"
              >
                + Create your first event
              </Link>
            }
          />
        ) : (
          orgEvents.map((evt) => (
            <Card key={evt.id} variant="paper" className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-medium">{evt.title}</h2>
                  <p className="text-xs text-[var(--text-ash)]">
                    {evt.city} · {evt.dateLabel} · {evt.applicationCount} applications ·{" "}
                    {evt.confirmedCount}/{evt.headcount} accepted
                  </p>
                </div>
                <EventStatusControls
                  eventId={evt.id}
                  initialStatus={evt.status}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <Link
                  href={`/agency/events/${evt.id}`}
                  className="inline-flex items-center rounded-full bg-[var(--surface-obsidian)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-on-dark)]"
                >
                  Manage event →
                </Link>
                <Link href={`/agency/events/${evt.id}/edit`} className="underline">
                  Edit
                </Link>
                <Link href={`/agency/events/${evt.id}?tab=applications`} className="underline">
                  Applications ({evt.applicationCount})
                </Link>
                <Link href={`/agency/events/${evt.id}?tab=tasks`} className="underline">
                  Tasks
                </Link>
                <Link href={`/agency/events/${evt.id}?tab=benefits`} className="underline">
                  Benefits
                </Link>
                <Link href={`/agency/events/${evt.id}?tab=payments`} className="underline">
                  Payments
                </Link>
              </div>
            </Card>
          ))
        )}
      </div>
    </AppShell>
  );
}
