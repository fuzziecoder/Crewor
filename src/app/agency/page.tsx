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
    >
      <Card variant="dark" className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Overview</p>
          <Badge tone="mint">Verified</Badge>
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
