import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default function AgencyDashboardPage() {
  return (
    <AppShell
      title="Agency console"
      subtitle="Verified agencies only can publish events to Crewor."
      showBottomNav={false}
      rightSlot={
        <Link
          href="/events"
          className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs font-medium"
        >
          Worker view
        </Link>
      }
    >
      <Card variant="dark" className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Kaveri Events & Crew</p>
          <Badge tone="mint">Verified</Badge>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">4</p>
            <p className="text-[11px] opacity-75">Active</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">88</p>
            <p className="text-[11px] opacity-75">Confirmed</p>
          </div>
          <div className="rounded-[12px] bg-white/10 p-2.5">
            <p className="font-display text-xl">1</p>
            <p className="text-[11px] opacity-75">Open issue</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            href="/agency/events/new"
            className="flex items-center justify-center rounded-full bg-[var(--aurora-lime)] px-3 py-2.5 text-xs font-medium text-[var(--text-ink)]"
          >
            + Import WhatsApp post
          </Link>
          <Link
            href="/agency/onboarding"
            className="flex items-center justify-center rounded-full bg-white/15 px-3 py-2.5 text-xs font-medium text-white"
          >
            Onboarding
          </Link>
        </div>
      </Card>

      <p className="pt-1 text-xs font-medium text-[var(--text-ash)]">Your events & rosters</p>
      {DEMO_EVENTS.slice(0, 2).map((evt) => (
        <Card key={evt.id} variant="paper" className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-medium">{evt.title}</h2>
              <p className="text-xs text-[var(--text-ash)]">
                {evt.dateLabel} · {evt.confirmedCount}/{evt.headcount} confirmed
              </p>
            </div>
            <Badge tone="lime">Published</Badge>
          </div>
          <div className="flex gap-3 text-xs font-medium">
            <Link href={`/events/${evt.id}/group`} className="underline">
              Group & notices
            </Link>
            <Link href="/leader/team" className="underline">
              Attendance
            </Link>
            <Link href={`/events/${evt.id}/report`} className="underline">
              Issues
            </Link>
          </div>
        </Card>
      ))}
    </AppShell>
  );
}
