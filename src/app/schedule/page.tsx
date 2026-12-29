import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default async function SchedulePage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/schedule");
  const confirmed = DEMO_EVENTS[0]!;

  return (
    <AppShell role={session.role} title="My Shifts">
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
            className="rounded-full bg-[var(--accent-volt)] px-3 py-1.5 text-xs font-medium text-[var(--text-ink)]"
          >
            QR Pass
          </Link>
          <Link
            href="/applications"
            className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white"
          >
            Offers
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
