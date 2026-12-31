import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import { createClient } from "@/lib/supabase/server";

interface AgencyEventSummary {
  id: string;
  title: string;
  city: string;
  dateLabel: string;
  confirmedCount: number;
  headcount: number;
  status: string;
}

export default async function AgencyEventsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency/events");

  let orgEvents: AgencyEventSummary[] = [];
  try {
    const supabase = await createClient();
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
        .order("created_at", { ascending: false });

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
    // Graceful fallback to demo events
  }

  const events: AgencyEventSummary[] =
    orgEvents.length > 0
      ? orgEvents
      : DEMO_EVENTS.filter((e) => e.category !== "community").map((e) => ({
          id: e.id,
          title: e.title,
          city: e.city,
          dateLabel: e.dateLabel,
          confirmedCount: e.confirmedCount,
          headcount: e.headcount,
          status: "published",
        }));

  return (
    <AppShell role="agency">
      <div className="mb-1 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
            Events
          </h1>
          <p className="text-xs text-[var(--text-ash)]">
            Click an event to manage its applications, tasks, benefits, and payments.
          </p>
        </div>
        <Link
          href="/agency/events/new"
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)] transition hover:brightness-95"
        >
          + Create event
        </Link>
      </div>
      {events.map((evt) => (
        <Card key={evt.id} variant="paper" className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-medium">{evt.title}</h2>
              <p className="text-xs text-[var(--text-ash)]">
                {evt.city} · {evt.dateLabel}
              </p>
            </div>
            <Badge tone={evt.status === "published" ? "lime" : "neutral"}>
              {evt.confirmedCount}/{evt.headcount} accepted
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
            <Link href={`/events/${evt.id}/group`} className="underline">
              Chat
            </Link>
          </div>
        </Card>
      ))}
    </AppShell>
  );
}
