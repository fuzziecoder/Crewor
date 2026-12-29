"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState, inputClassName } from "@/components/ui/primitives";
import { DEMO_EVENTS, type DemoCategory, type DemoPayType } from "@/lib/data/demo-data";

const PHASE1_CATEGORIES: Array<{ value: "all" | DemoCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "weddings", label: "Weddings" },
  { value: "tech", label: "Tech" },
  { value: "concerts", label: "Concerts" },
  { value: "catering", label: "Catering" },
  { value: "corporate", label: "Corporate" },
  { value: "promotions", label: "Promotions" },
  { value: "sports", label: "Sports" },
];

export default function EventsPage() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const [category, setCategory] = useState<"all" | DemoCategory>("all");
  const [payType, setPayType] = useState<"all" | DemoPayType>("all");

  // Community volunteering is Phase 4 — excluded from Phase 1 feed
  const activeEvents = useMemo(
    () => DEMO_EVENTS.filter((e) => e.category !== "community"),
    []
  );
  const cities = useMemo(
    () => Array.from(new Set(activeEvents.map((e) => e.city))),
    [activeEvents]
  );

  const filtered = useMemo(() => {
    return activeEvents.filter((evt) => {
      if (city !== "all" && evt.city !== city) return false;
      if (category !== "all" && evt.category !== category) return false;
      if (payType !== "all" && evt.payType !== payType) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          evt.title.toLowerCase().includes(q) ||
          evt.roleTitle.toLowerCase().includes(q) ||
          evt.venue.toLowerCase().includes(q) ||
          evt.city.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeEvents, query, city, category, payType]);

  return (
    <AppShell role="worker" title="Shifts">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search role, venue, or city..."
        className={`${inputClassName} rounded-full px-4`}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {PHASE1_CATEGORIES.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setCategory(item.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
              category === item.value
                ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label="Filter by city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className={inputClassName}
        >
          <option value="all">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by pay type"
          value={payType}
          onChange={(e) => setPayType(e.target.value as "all" | DemoPayType)}
          className={inputClassName}
        >
          <option value="all">All pay types</option>
          <option value="paid">Paid</option>
          <option value="stipend">Stipend</option>
          <option value="benefit_only">Benefit-only</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching shifts"
          description="Try clearing a filter or switching city."
        />
      ) : (
        filtered.map((evt) => (
          <Link key={evt.id} href={`/events/${evt.id}`}>
            <Card variant="paper" className="space-y-2 transition hover:border-[var(--surface-obsidian)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base leading-snug font-medium text-[var(--text-ink)]">
                    {evt.title}
                  </h2>
                  <p className="text-xs text-[var(--text-ash)]">
                    {evt.agency} · {evt.city}
                  </p>
                </div>
                <Badge tone={evt.payType === "paid" ? "lime" : "pink"}>
                  {evt.payAmountInr ? `₹${evt.payAmountInr}` : evt.payType.replace("_", " ")}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-ash)]">
                <span>{evt.roleTitle}</span>
                <span>·</span>
                <span>{evt.dateLabel}</span>
                <span>·</span>
                <span>
                  {evt.confirmedCount}/{evt.headcount} confirmed
                </span>
              </div>
            </Card>
          </Link>
        ))
      )}
    </AppShell>
  );
}
