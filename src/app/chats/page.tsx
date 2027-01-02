import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ChatsPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/chats");

  const supabase = await createClient();
  let groups: Array<{ id: string; title: string; city: string; tag: string }> = [];

  if (session.role === "agency") {
    // Agencies automatically see a private chat group for EVERY event they created
    const { data: memberships } = await supabase
      .from("memberships")
      .select("org_id")
      .eq("user_id", session.userId)
      .limit(10);
    const orgIds = (memberships ?? []).map((m) => String(m.org_id)).filter(Boolean);
    if (orgIds.length > 0) {
      const { data: evtRows } = await supabase
        .from("events")
        .select("id, title, city, status")
        .in("org_id", orgIds)
        .order("created_at", { ascending: false });
      groups = (evtRows ?? []).map((e) => ({
        id: String(e.id),
        title: String(e.title),
        city: String(e.city),
        tag: e.status === "published" ? "Live group" : String(e.status),
      }));
    }
  } else {
    // Volunteers automatically see event groups where they are shortlisted or selected
    const { data: appRows } = await supabase
      .from("applications")
      .select("event_id, status, events(id, title, city)")
      .eq("worker_id", session.userId)
      .in("status", ["shortlisted", "selected"])
      .order("created_at", { ascending: false });

    groups = (appRows ?? [])
      .map((r) => {
        const evt = Array.isArray(r.events)
          ? r.events[0]
          : (r.events as { id?: string; title?: string; city?: string } | null);
        if (!evt?.id) return null;
        return {
          id: String(evt.id),
          title: String(evt.title),
          city: String(evt.city),
          tag: r.status === "selected" ? "Selected" : "Shortlisted",
        };
      })
      .filter((e): e is { id: string; title: string; city: string; tag: string } => e !== null);
  }

  return (
    <AppShell
      role={session.role}
      title="Chats"
      subtitle="Private event groups — created automatically for each event."
    >
      {groups.length === 0 ? (
        <EmptyState
          title="No active event groups yet"
          description={
            session.role === "agency"
              ? "Create an event and its private crew chat group will appear here automatically."
              : "Once an agency selects you for an event, you will automatically join its private chat group here."
          }
          action={
            <Link
              href={session.role === "agency" ? "/agency/events/new" : "/events"}
              className="inline-flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-white"
            >
              {session.role === "agency" ? "+ Create event" : "Browse events"}
            </Link>
          }
        />
      ) : (
        groups.map((evt) => (
          <Link key={evt.id} href={`/events/${evt.id}/group`}>
            <Card variant="paper" className="space-y-1 transition hover:border-[var(--surface-obsidian)]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-medium">{evt.title}</p>
                <Badge tone="mint">{evt.tag}</Badge>
              </div>
              <p className="text-xs text-[var(--text-ash)]">{evt.city} · Tap to open group chat →</p>
            </Card>
          </Link>
        ))
      )}
    </AppShell>
  );
}
