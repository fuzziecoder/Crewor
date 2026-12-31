import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default async function AgencyDashboardPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency");

  const events = DEMO_EVENTS.filter((e) => e.category !== "community").slice(0, 2);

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
          <div className="flex items-center gap-2">
            <Badge tone="mint">Verified</Badge>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">3</p>
            <p className="text-[11px] opacity-75">Events</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">50</p>
            <p className="text-[11px] opacity-75">Confirmed</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">1</p>
            <p className="text-[11px] opacity-75">Issue</p>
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
            href="/events"
            className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Browse public events →
          </Link>
        </div>
      </Card>

      <Card variant="paper" className="space-y-2.5">
        <p className="text-xs font-medium text-[var(--text-ash)]">Operations & tools</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            { href: "/agency/applications", label: "Applications" },
            { href: "/agency/tasks", label: "Tasks" },
            { href: "/agency/benefits", label: "Benefits & kits" },
            { href: "/agency/certificates", label: "Certificates" },
            { href: "/agency/payments", label: "Payment records" },
            { href: "/safety", label: "Safety Mode" },
            { href: "/notifications", label: "Notifications" },
            { href: "/settings/language", label: "Language" },
          ].map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="flex items-center justify-between rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
            >
              <span>{tool.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </Card>

      {events.map((evt) => (
        <Card key={evt.id} variant="paper" className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-medium">{evt.title}</h2>
              <p className="text-xs text-[var(--text-ash)]">
                {evt.dateLabel} · {evt.confirmedCount}/{evt.headcount} confirmed
              </p>
            </div>
            <Badge tone="lime">Live</Badge>
          </div>
          <Link href={`/events/${evt.id}/group`} className="text-xs font-medium underline">
            Open event chat →
          </Link>
        </Card>
      ))}
    </AppShell>
  );
}
