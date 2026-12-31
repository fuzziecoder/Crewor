"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useSavedEvents } from "@/lib/hooks/use-client-prefs";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

export default function SavedPage() {
  const { savedIds, toggleSave } = useSavedEvents();
  const { events: allEvents, loading } = useLiveEvents();
  const savedEvents = allEvents.filter((e) => savedIds.includes(e.id));

  return (
    <AppShell title="Saved" subtitle="Hearted shifts and closing dates.">
      {loading ? (
        <Card variant="paper" className="py-6 text-center text-xs text-[var(--text-ash)]">
          Loading saved events...
        </Card>
      ) : savedEvents.length === 0 ? (
        <EmptyState
          title="Nothing saved yet"
          description="Tap the heart on any event card to keep track of its closing date."
          action={
            <Link href="/events" className="text-xs font-medium underline">
              Explore shifts
            </Link>
          }
        />
      ) : (
        savedEvents.map((evt) => (
          <Card key={evt.id} variant="paper" className="flex items-center justify-between gap-3">
            <Link href={`/events/${evt.id}`} className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-display text-sm font-medium">{evt.title}</p>
              <p className="text-xs text-[var(--text-ash)]">
                {evt.city} · {evt.closeDateLabel}
              </p>
              <Badge tone="lime">{evt.payAmountInr ? `₹${evt.payAmountInr}` : evt.payType}</Badge>
            </Link>
            <button
              type="button"
              aria-label="Remove saved event"
              onClick={() => toggleSave(evt.id)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-volt-soft)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#1A1E1F" stroke="#1A1E1F" strokeWidth="2">
                <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
              </svg>
            </button>
          </Card>
        ))
      )}
    </AppShell>
  );
}
