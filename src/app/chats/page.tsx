import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default async function ChatsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/chats");

  const groups = DEMO_EVENTS.filter((e) => e.category !== "community").slice(0, 2);

  return (
    <AppShell role={session.role} title="Chats" subtitle="Private event groups & team leader DMs only.">
      <p className="text-[11px] font-medium text-[var(--text-ash)]">Event groups</p>
      {groups.map((evt) => (
        <Link key={evt.id} href={`/events/${evt.id}/group`}>
          <Card variant="paper" className="space-y-1 transition hover:border-[var(--surface-obsidian)]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-medium">{evt.title}</p>
              <Badge tone="mint">Group</Badge>
            </div>
            <p className="text-xs text-[var(--text-ash)]">
              {evt.teamLeader}: Reporting gate is {evt.venue}.
            </p>
          </Card>
        </Link>
      ))}

      <p className="pt-2 text-[11px] font-medium text-[var(--text-ash)]">Direct messages</p>
      <Card variant="paper" className="space-y-1">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-medium">Karthik R. (Team leader)</p>
          <Badge tone="neutral">Verified</Badge>
        </div>
        <p className="text-xs text-[var(--text-ash)]">
          DMs are allowed only between a worker and their assigned team leader or agency.
        </p>
      </Card>
    </AppShell>
  );
}
