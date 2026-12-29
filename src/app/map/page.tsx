"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";
import { useSavedEvents } from "@/lib/hooks/use-client-prefs";

export default function MapPage() {
  const events = DEMO_EVENTS.filter((e) => e.category !== "community");
  const [selectedId, setSelectedId] = useState(events[0]!.id);
  const selected = events.find((e) => e.id === selectedId) ?? events[0]!;
  const { isSaved, toggleSave } = useSavedEvents();
  const saved = isSaved(selected.id);

  return (
    <AppShell role="worker" title="Map" subtitle="Tap a pin to preview venue details.">
      <div className="relative flex h-64 flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[#EAEDF0] p-4">
        {/* Clean minimal map grid pattern */}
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
                {evt.city} · ₹{evt.payAmountInr ?? 0}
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

      {/* Bottom preview card */}
      <Card variant="paper" className="overflow-hidden p-0">
        <div className="h-24 w-full" style={{ background: selected.coverGradient }} />
        <div className="flex items-start justify-between gap-2 p-3.5">
          <Link href={`/events/${selected.id}`} className="min-w-0 flex-1 space-y-0.5">
            <p className="truncate font-display text-sm font-medium">{selected.title}</p>
            <p className="truncate text-xs text-[var(--text-ash)]">
              {selected.dateLabel} · {selected.distanceKm} km away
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
    </AppShell>
  );
}
