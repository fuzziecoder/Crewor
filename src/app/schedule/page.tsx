import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { QrTicketCard } from "@/components/shifts/qr-ticket-card";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

interface ShiftTicket {
  id: string;
  eventTitle: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  roleTitle: string;
  status: "shortlisted" | "selected" | "confirmed";
  code: string;
}

export default async function SchedulePage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/schedule");

  const supabase = await createClient();
  const { data: appRows } = await supabase
    .from("applications")
    .select(
      "id, status, qr_pass_code, created_at, events(title, city, venues(name)), positions(title), shifts(label, start_at)"
    )
    .eq("worker_id", session.userId)
    .in("status", ["shortlisted", "selected", "confirmed"])
    .order("created_at", { ascending: false });

  const tickets: ShiftTicket[] = (appRows ?? []).map((row) => {
    const rawEvt = row.events as
      | { title?: string; city?: string; venues?: { name?: string } | Array<{ name?: string }> | null }
      | Array<{ title?: string; city?: string; venues?: { name?: string } | Array<{ name?: string }> | null }>
      | null;
    const evt = Array.isArray(rawEvt) ? rawEvt[0] : rawEvt;
    const venueObj = Array.isArray(evt?.venues) ? evt?.venues[0] : evt?.venues;
    const posObj = Array.isArray(row.positions) ? row.positions[0] : (row.positions as { title?: string } | null);
    const shiftObj = Array.isArray(row.shifts) ? row.shifts[0] : (row.shifts as { label?: string; start_at?: string } | null);

    const status: ShiftTicket["status"] =
      row.status === "confirmed"
        ? "confirmed"
        : row.status === "selected"
        ? "selected"
        : "shortlisted";

    const rawCode =
      (row as { qr_pass_code?: string | null }).qr_pass_code ||
      `CRW-${String(row.id).replace(/-/g, "").slice(0, 10).toUpperCase()}`;

    const dateLabel = shiftObj?.start_at
      ? new Date(shiftObj.start_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : new Date(row.created_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });

    return {
      id: String(row.id),
      eventTitle: evt?.title || "Crewor Event",
      dateLabel,
      timeLabel: shiftObj?.label || "Check event details",
      venue: venueObj?.name || evt?.city || "Venue TBA",
      roleTitle: posObj?.title || "Volunteer Crew",
      status,
      code: rawCode,
    };
  });

  return (
    <AppShell
      role={session.role}
      title="My Shifts"
      subtitle="Shortlisted and confirmed shifts include your unique QR check-in pass."
    >
      <div className="flex flex-wrap gap-2">
        <Link
          href="/applications"
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)]"
        >
          All Applications →
        </Link>
        <Link
          href="/payments"
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)]"
        >
          Payments
        </Link>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          title="No shortlisted or confirmed shifts yet"
          description="Once an agency shortlists or selects your application, your unique QR Crew Pass will appear right here."
          action={
            <Link
              href="/events"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)]"
            >
              Browse events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => (
            <div key={t.id} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-medium text-[var(--text-ash)]">{t.roleTitle}</p>
                <Badge tone={t.status === "confirmed" ? "mint" : "lime"}>{t.status}</Badge>
              </div>
              <QrTicketCard
                eventTitle={t.eventTitle}
                dateLabel={t.dateLabel}
                timeLabel={t.timeLabel}
                venue={t.venue}
                roleTitle={t.roleTitle}
                status={t.status}
                code={t.code}
              />
            </div>
          ))}
        </div>
      )}

      <Card variant="paper" className="text-[11px] text-[var(--text-ash)]">
        Duplicate check-in scans are blocked server-side and manual corrections are logged to <code>audit_log</code>.
      </Card>
    </AppShell>
  );
}
