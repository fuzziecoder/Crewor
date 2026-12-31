import Link from "next/link";
import { notFound } from "next/navigation";
import { EventDetailClient } from "@/components/events/event-detail-client";
import { mapDbEventToLiveEvent, type RawDbEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select(
      "id, title, category, description, city, pay_type, status, is_volunteer, apply_open_at, apply_close_at, dress_code, created_at, organisations(name, status), venues(name, city, map_url), positions(id, title, headcount, confirmed_count, pay_amount_inr), shifts(label, start_at, end_at), benefits(label)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="font-display text-xl font-medium">Event not found</h1>
        <p className="text-xs text-[var(--text-ash)]">
          This event may have been closed or removed by the organiser.
        </p>
        <Link
          href="/events"
          className="rounded-full bg-[var(--surface-obsidian)] px-5 py-2.5 text-xs font-medium text-white"
        >
          Back to events
        </Link>
      </main>
    );
  }

  const event = mapDbEventToLiveEvent(data as unknown as RawDbEvent);
  if (!event.id) notFound();

  return <EventDetailClient event={event} />;
}
