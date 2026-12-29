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
    <AppShell role={session.role} title="Chats" subtitle="Private event groups.">
      {groups.map((evt) => (
        <Link key={evt.id} href={`/events/${evt.id}/group`}>
          <Card variant="paper" className="space-y-1.5 transition hover:border-[var(--surface-obsidian)]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-medium">{evt.title}</p>
              <Badge tone="mint">Private</Badge>
            </div>
            <p className="text-xs text-[var(--text-ash)]">
              {evt.teamLeader}: Reporting gate is {evt.venue}.
            </p>
          </Card>
        </Link>
      ))}
    </AppShell>
  );
}
