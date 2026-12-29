import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default function MapPage() {
  const events = DEMO_EVENTS.filter((e) => e.category !== "community");

  return (
    <AppShell role="worker" title="Map" subtitle="Venue locations & Google Maps directions.">
      <Card variant="glass" className="relative flex h-44 flex-col justify-between overflow-hidden p-4">
        <div className="flex flex-wrap gap-2">
          {events.map((evt) => (
            <Link
              key={evt.id}
              href={`/events/${evt.id}`}
              className="rounded-full bg-[var(--surface-obsidian)] px-3 py-1 text-[11px] font-medium text-[var(--text-on-dark)]"
            >
              {evt.city} · ₹{evt.payAmountInr ?? 0}
            </Link>
          ))}
        </div>
        <p className="text-[11px] text-[var(--text-ash)]">
          Stored Google Maps venue links (live map tiles arrive in Phase 4).
        </p>
      </Card>

      {events.map((evt) => (
        <Card key={evt.id} variant="paper" className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-medium">{evt.venue}</p>
            <p className="truncate text-xs text-[var(--text-ash)]">{evt.title}</p>
          </div>
          <a
            href={evt.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Badge tone="lime">Open map →</Badge>
          </a>
        </Card>
      ))}
    </AppShell>
  );
}
