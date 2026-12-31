import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function ChatsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/chats");

  const supabase = await createClient();
  const { data: appRows } = await supabase
    .from("applications")
    .select("event_id, events(id, title, city)")
    .eq("worker_id", session.userId)
    .in("status", ["shortlisted", "selected", "confirmed"])
    .order("created_at", { ascending: false });

  const groups = (appRows ?? [])
    .map((r) => (Array.isArray(r.events) ? r.events[0] : (r.events as { id?: string; title?: string; city?: string } | null)))
    .filter((e): e is { id: string; title: string; city: string } => Boolean(e?.id));

  return (
    <AppShell role={session.role} title="Chats" subtitle="Private event groups & team leader DMs only.">
      {groups.length === 0 ? (
        <EmptyState
          title="No active event groups yet"
          description="Only shortlisted or confirmed crew can open private event groups."
          action={
            <Link
              href="/events"
              className="inline-flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-white"
            >
              Browse events
            </Link>
          }
        />
      ) : (
        groups.map((evt) => (
          <Link key={evt.id} href={`/events/${evt.id}/group`}>
            <Card variant="paper" className="space-y-1 transition hover:border-[var(--surface-obsidian)]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-medium">{evt.title}</p>
                <Badge tone="mint">Group</Badge>
              </div>
              <p className="text-xs text-[var(--text-ash)]">{evt.city}</p>
            </Card>
          </Link>
        ))
      )}
    </AppShell>
  );
}
