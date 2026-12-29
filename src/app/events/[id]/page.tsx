import { redirect } from "next/navigation";
import { EventDetailClient } from "@/components/events/event-detail-client";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState } from "@/components/ui/primitives";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import Link from "next/link";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getAppSession();

  // Shared link while signed out -> login, then return to this event
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/events/${id}`)}`);
  }
  if (!session.onboarded) {
    redirect(`/onboarding?next=${encodeURIComponent(`/events/${id}`)}`);
  }

  const event = DEMO_EVENTS.find((e) => e.id === id);
  if (!event) {
    return (
      <AppShell role={session.role} title="Event not found">
        <EmptyState
          title="We couldn't find this event"
          description="It may have closed or been removed."
          action={
            <Link href="/events" className="text-xs font-medium underline">
              Back to home
            </Link>
          }
        />
      </AppShell>
    );
  }

  return <EventDetailClient event={event} role={session.role} />;
}
