import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default function SchedulePage() {
  const confirmed = DEMO_EVENTS[0]!;

  return (
    <AppShell title="My schedule" subtitle="Confirmed shifts and event-day shortcuts.">
      <Card variant="dark" className="space-y-2">
        <Badge tone="lime">Next shift</Badge>
        <h2 className="font-display text-lg font-normal">{confirmed.title}</h2>
        <p className="text-xs opacity-80">
          {confirmed.dateLabel} · {confirmed.shiftLabel}
        </p>
        <p className="text-xs opacity-80">{confirmed.venue}</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <Link
            href="/pass"
            className="rounded-full bg-[var(--aurora-lime)] px-3 py-1.5 text-xs font-medium text-[var(--text-ink)]"
          >
            Show QR Pass
          </Link>
          <Link
            href={`/events/${confirmed.id}/group`}
            className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white"
          >
            Event group
          </Link>
          <Link
            href="/payments"
            className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white"
          >
            Payments
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}
