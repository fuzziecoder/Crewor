"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState, inputClassName } from "@/components/ui/primitives";
import type { EventPayType } from "@/lib/events/types";
import { useSavedEvents } from "@/lib/hooks/use-client-prefs";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

type QuickFilter = "all" | "today" | "tomorrow" | "paid";

export default function SearchPage() {
  const { events: allEvents, loading } = useLiveEvents();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [payType, setPayType] = useState<"all" | EventPayType>("all");
  const { isSaved, toggleSave } = useSavedEvents();

  const results = useMemo(() => {
    let list = allEvents.filter((e) => e.category !== "community");
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.roleTitle.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q)
      );
    }
    if (filter === "today") list = list.filter((e) => e.whenTag === "today");
    if (filter === "tomorrow") list = list.filter((e) => e.whenTag === "tomorrow");
    if (filter === "paid") list = list.filter((e) => e.payType === "paid");
    if (payType !== "all") list = list.filter((e) => e.payType === payType);
    return list;
  }, [allEvents, query, filter, payType]);

  return (
    <AppShell title="Search">
      <input
        type="search"
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search weddings, tech, role, venue..."
        className={`${inputClassName} rounded-full px-4`}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {(["all", "today", "tomorrow", "paid"] as QuickFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition ${
              filter === key
                ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
            }`}
          >
            {key}
          </button>
        ))}
        <select
          aria-label="Pay type"
          value={payType}
          onChange={(e) => setPayType(e.target.value as "all" | EventPayType)}
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-xs font-medium"
        >
          <option value="all">Pay type</option>
          <option value="paid">Paid</option>
          <option value="stipend">Stipend</option>
          <option value="benefit_only">Benefit-only</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>

      {loading ? (
        <Card variant="paper" className="py-6 text-center text-xs text-[var(--text-ash)]">
          Loading live events...
        </Card>
      ) : results.length === 0 ? (
        <EmptyState
          title="No results found"
          description="Try a different keyword or clear the quick filter."
        />
      ) : (
        results.map((evt) => {
          const saved = isSaved(evt.id);
          return (
            <Card key={evt.id} variant="paper" className="flex items-center justify-between gap-3">
              <Link href={`/events/${evt.id}`} className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate font-display text-sm font-medium">{evt.title}</p>
                <p className="truncate text-xs text-[var(--text-ash)]">
                  {evt.venue} · {evt.city}
                </p>
                <div className="flex gap-1.5 pt-1">
                  <Badge tone="lime">{evt.payAmountInr ? `₹${evt.payAmountInr}` : evt.payType}</Badge>
                  <Badge tone="neutral">{evt.dateLabel}</Badge>
                </div>
              </Link>
              <button
                type="button"
                aria-label={saved ? "Unsave" : "Save"}
                onClick={() => toggleSave(evt.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)]"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "#1A1E1F" : "none"} stroke="#1A1E1F" strokeWidth="2">
                  <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
                </svg>
              </button>
            </Card>
          );
        })
      )}
    </AppShell>
  );
}
