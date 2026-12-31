import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import { createClient } from "@/lib/supabase/server";

interface AgencyEventCard {
  id: string;
  title: string;
  city: string;
  dateLabel: string;
  confirmedCount: number;
  headcount: number;
  status: string;
}

export default async function AgencyDashboardPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency");

  const supabase = await createClient();
  let orgEvents: AgencyEventCard[] = [];

  try {
    const { data: memberships } = await supabase
      .from("memberships")
      .select("org_id")
      .eq("user_id", session.userId)
      .limit(1);

    const orgId = memberships?.[0]?.org_id;
    if (orgId) {
      const { data: rows } = await supabase
        .from("events")
        .select("id, title, city, status, created_at, positions(headcount, confirmed_count)")
        .eq("org_id", orgId)
        .order("created_at", { ascending: false })
        .limit(6);

      if (rows && rows.length > 0) {
        orgEvents = rows.map((row) => {
          const positions = Array.isArray(row.positions) ? row.positions : [];
          const headcount = positions.reduce(
            (sum: number, p: { headcount?: number | null }) => sum + (Number(p?.headcount) || 0),
            0
          );
          const confirmedCount = positions.reduce(
            (sum: number, p: { confirmed_count?: number | null }) => sum + (Number(p?.confirmed_count) || 0),
            0
          );
          return {
            id: String(row.id),
            title: String(row.title),
            city: String(row.city),
            dateLabel: new Date(row.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
            confirmedCount,
            headcount,
            status: String(row.status),
          };
        });
      }
    }
  } catch {
    // Fall back gracefully to demo preview cards if DB query fails
  }

  const events: AgencyEventCard[] =
    orgEvents.length > 0
      ? orgEvents
      : DEMO_EVENTS.filter((e) => e.category !== "community")
          .slice(0, 2)
          .map((e) => ({
            id: e.id,
            title: e.title,
            city: e.city,
            dateLabel: e.dateLabel,
            confirmedCount: e.confirmedCount,
            headcount: e.headcount,
            status: "published",
          }));

  const totalConfirmed = events.reduce((s, e) => s + e.confirmedCount, 0);

  return (
    <AppShell
      role="agency"
      title={session.orgName ?? "Agency Home"}
      subtitle={session.orgCity ?? "Verified workspace"}
      rightSlot={
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
        >
          <span>Public events</span>
          <span aria-hidden="true">→</span>
        </Link>
      }
    >
      <Card variant="dark" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Overview</p>
          <Badge tone="mint">Verified</Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">{events.length}</p>
            <p className="text-[11px] opacity-75">Events</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">{totalConfirmed}</p>
            <p className="text-[11px] opacity-75">Confirmed</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">
              {events.filter((e) => e.status === "published").length}
            </p>
            <p className="text-[11px] opacity-75">Live</p>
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
            All events →
          </Link>
        </div>
      </Card>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--text-ash)]">
          Open an event to manage its applications, tasks, benefits, and payments.
        </p>
        {events.map((evt) => (
          <Card key={evt.id} variant="paper" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-medium">{evt.title}</h2>
                <p className="text-xs text-[var(--text-ash)]">
                  {evt.city} · {evt.dateLabel} · {evt.confirmedCount}/{evt.headcount} accepted
                </p>
              </div>
              <Badge tone={evt.status === "published" ? "lime" : "neutral"}>
                {evt.status === "published" ? "Live" : evt.status}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              <Link
                href={`/agency/events/${evt.id}`}
                className="inline-flex items-center rounded-full bg-[var(--surface-obsidian)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--text-on-dark)]"
              >
                Manage event →
              </Link>
              <Link href={`/agency/events/${evt.id}?tab=applications`} className="underline">
                Applications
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
        ))}
      </div>
    </AppShell>
  );
}
