import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default async function AgencyEventsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/agency/events");

  const events = DEMO_EVENTS.filter((e) => e.category !== "community");

  return (
    <AppShell role="agency" title="Events">
      {events.map((evt) => (
        <Card key={evt.id} variant="paper" className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-medium">{evt.title}</h2>
              <p className="text-xs text-[var(--text-ash)]">
                {evt.city} · {evt.dateLabel}
              </p>
            </div>
            <Badge tone="lime">
              {evt.confirmedCount}/{evt.headcount}
            </Badge>
          </div>
          <div className="flex gap-3 text-xs font-medium">
            <Link href={`/events/${evt.id}`} className="underline">
              Details
            </Link>
            <Link href={`/events/${evt.id}/group`} className="underline">
              Chat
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
