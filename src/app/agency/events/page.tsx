import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { EventStatusControls } from "@/components/agency/event-status-controls";
import { Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface AgencyEventSummary {
  id: string;
  title: string;
  city: string;
  dateLabel: string;
  confirmedCount: number;
  headcount: number;
  applicationCount: number;
  status: string;
}

export default async function AgencyEventsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency/events");

  const supabase = await createClient();
  let orgEvents: AgencyEventSummary[] = [];

  const { data: memberships } = await supabase
    .from("memberships")
    .select("org_id")
    .eq("user_id", session.userId)
    .limit(10);

  const ownedOrgIds = (memberships ?? []).map((m) => String(m.org_id)).filter(Boolean);
  if (ownedOrgIds.length > 0) {
    let { data: rows } = await supabase
      .from("events")
      .select(
        "id, title, city, status, created_at, positions(headcount, confirmed_count), applications(id, status)"
      )
      .in("org_id", ownedOrgIds)
      .order("created_at", { ascending: false });

    const { error: rowsErr } = rows
      ? { error: null }
      : await supabase
          .from("events")
          .select("id")
          .in("org_id", ownedOrgIds)
          .limit(1);

    if (rowsErr) {
      console.error("[agency/events] events join error:", rowsErr.code, rowsErr.message);
      const fallback = await supabase
        .from("events")
        .select("id, title, city, status, created_at, positions(headcount, confirmed_count)")
        .in("org_id", ownedOrgIds)
        .order("created_at", { ascending: false });
      rows = fallback.data as typeof rows;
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

  return (
    <AppShell role="agency">
      <div className="mb-1 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
            Your Events ({orgEvents.length})
          </h1>
          <p className="text-xs text-[var(--text-ash)]">
            Only events owned by your agency are shown. Click an event to manage its applications, tasks, benefits, and payments.
          </p>
        </div>
        <Link
          href="/agency/events/new"
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)] transition hover:brightness-95"
        >
          + Create event
        </Link>
      </div>

      {orgEvents.length === 0 ? (
        <EmptyState
          title="No events yet"
          description="Events created by other agencies are never shown here. Create your first event to get started."
          action={
            <Link
              href="/agency/events/new"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)]"
            >
              + Create event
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
                  {evt.city} · {evt.dateLabel} · {evt.applicationCount} applications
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
                Edit / Delete
              </Link>
              <Link href={`/agency/events/${evt.id}?tab=applications`} className="underline">
                Applications ({evt.applicationCount})
              </Link>
              <Link href={`/agency/events/${evt.id}?tab=tasks`} className="underline">
                Tasks
              </Link>
              <Link href={`/events/${evt.id}/group`} className="underline">
                Chat
              </Link>
            </div>
          </Card>
        ))
      )}
    </AppShell>
  );
}
