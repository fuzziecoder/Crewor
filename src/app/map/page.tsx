"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useSavedEvents } from "@/lib/hooks/use-client-prefs";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

export default function MapPage() {
  const { events: allEvents, loading } = useLiveEvents();
  const events = allEvents.filter((e) => e.category !== "community");
  const [selectedId, setSelectedId] = useState<string>("");
  const selected = events.find((e) => e.id === selectedId) ?? events[0];
  const { isSaved, toggleSave } = useSavedEvents();
  const saved = selected ? isSaved(selected.id) : false;

  return (
    <AppShell title="Map" subtitle="Live pins from published events. Tap a pin to preview.">
      {loading ? (
        <Card variant="paper" className="py-8 text-center text-xs text-[var(--text-ash)]">
          Loading live event pins...
        </Card>
      ) : !selected ? (
        <EmptyState
          title="No published events on the map yet"
          description="As soon as a verified agency publishes an event, its venue pin appears here in real time."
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
        <>
          <div className="relative flex h-64 flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[#EAEDF0] p-4">
            <div
              className="pointer-events-none absolute inset-0 opacity-50"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #D5DAE0 1px, transparent 1px), linear-gradient(to bottom, #D5DAE0 1px, transparent 1px)",
                backgroundSize: "36px 36px",
              }}
            />
            <div className="relative flex flex-wrap gap-2">
              {events.map((evt) => {
                const active = evt.id === selected.id;
                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSelectedId(evt.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
                    }`}
                  >
                    {evt.city} · {evt.payAmountInr ? `₹${evt.payAmountInr}` : evt.payType}
                  </button>
                );
              })}
            </div>
            <a
              href={selected.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative self-end rounded-full bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
            >
              Open in Google Maps →
            </a>
          </div>

          <Card variant="paper" className="overflow-hidden p-0">
            <div className="h-24 w-full" style={{ background: selected.coverGradient }} />
            <div className="flex items-start justify-between gap-2 p-3.5">
              <Link href={`/events/${selected.id}`} className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate font-display text-sm font-medium">{selected.title}</p>
                <p className="truncate text-xs text-[var(--text-ash)]">
                  {selected.venue} · {selected.dateLabel}
                </p>
                <Badge tone="lime" className="mt-1">
                  {selected.payAmountInr ? `₹${selected.payAmountInr}` : selected.payType}
                </Badge>
              </Link>
              <button
                type="button"
                aria-label={saved ? "Unsave" : "Save"}
                onClick={() => toggleSave(selected.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)]"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "#1A1E1F" : "none"} stroke="#1A1E1F" strokeWidth="2">
                  <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
                </svg>
              </button>
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}
