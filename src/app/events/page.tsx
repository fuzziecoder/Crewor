"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { INDIAN_CITIES } from "@/components/ui/city-select";
import { DEMO_EVENTS, type DemoCategory } from "@/lib/data/demo-data";
import { useAcceptedEvents, useSavedEvents } from "@/lib/hooks/use-client-prefs";

const CHIPS: Array<{ value: "all" | DemoCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "weddings", label: "Weddings" },
  { value: "tech", label: "Tech" },
  { value: "concerts", label: "Concerts" },
  { value: "corporate", label: "Corporate" },
  { value: "catering", label: "Catering" },
];

export default function HomePage() {
  const [city, setCity] = useState("All cities");
  const [category, setCategory] = useState<"all" | DemoCategory>("all");
  const [showBanner, setShowBanner] = useState(true);
  const { isSaved, toggleSave } = useSavedEvents();
  const { getSpotsLeft } = useAcceptedEvents();

  const events = useMemo(() => {
    return DEMO_EVENTS.filter((e) => {
      if (e.category === "community") return false;
      if (city !== "All cities" && e.city !== city) return false;
      if (category !== "all" && e.category !== category) return false;
      return true;
    });
  }, [city, category]);

  const friendsEvents = useMemo(
    () => events.filter((e) => e.friendsGoing.length > 0),
    [events]
  );

  return (
    <AppShell
      role="worker"
      rightSlot={
        <div className="flex items-center gap-1.5">
          <Link
            href="/schedule"
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
          >
            My Shifts
          </Link>
          <Link
            href="/search"
            aria-label="Search shifts"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111315" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
        </div>
      }
    >
      {/* City selector + Greeting */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] text-[var(--text-ash)]">Your location</p>
          <select
            aria-label="Select city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="font-display bg-transparent text-lg font-medium text-[var(--text-ink)] focus:outline-none"
          >
            <option value="All cities">All cities</option>
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <Link
          href="/applications"
          aria-label="Notifications"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111315" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </Link>
      </div>

      {/* TripGlide-style Search pill + filter button */}
      <Link
        href="/search"
        className="flex items-center justify-between rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--text-ash)]"
      >
        <span>Search shifts, venues, roles...</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-white">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
          </svg>
        </span>
      </Link>

      {/* Dismissible Volt accent banner */}
      {showBanner ? (
        <div className="flex items-start justify-between gap-2 rounded-[20px] bg-[var(--accent-volt)] px-4 py-3 text-[var(--text-ink)]">
          <div className="space-y-0.5">
            <p className="font-display text-sm font-semibold">Zero fee to apply. Always.</p>
            <p className="text-[11px] opacity-80">
              Verified agencies only. Phone stays hidden until you accept.
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss banner"
            onClick={() => setShowBanner(false)}
            className="rounded-full px-2 py-0.5 text-sm font-medium opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      ) : null}

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CHIPS.map((chip) => {
          const active = category === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setCategory(chip.value)}
              className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap transition ${
                active
                  ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                  : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* For you section */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="font-display text-lg font-medium text-[var(--text-ink)]">For you</h2>
        <Link href="/search" className="text-xs font-medium text-[var(--text-ash)] underline">
          See all
        </Link>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No shifts in this filter"
          description="Switch city or pick All categories to see open roles."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((evt) => {
            const saved = isSaved(evt.id);
            const spotsLeft = getSpotsLeft(evt.id, evt.headcount, evt.confirmedCount);
            return (
              <article
                key={evt.id}
                className="overflow-hidden rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)]"
              >
                {/* Cover artwork */}
                <div
                  className="relative flex h-40 flex-col justify-between p-3.5 text-white"
                  style={{ background: evt.coverGradient }}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium backdrop-blur-md">
                      {evt.category}
                    </span>
                    <button
                      type="button"
                      aria-label={saved ? "Unsave event" : "Save event"}
                      onClick={() => toggleSave(evt.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-md"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? "#DCFCE7" : "none"} stroke={saved ? "#DCFCE7" : "#FFFFFF"} strokeWidth="2">
                        <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
                      </svg>
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] opacity-85">{evt.city} · {evt.agency} {evt.agencyVerified ? "✓" : ""}</p>
                      <h3 className="font-display text-lg leading-tight font-medium">{evt.title}</h3>
                    </div>
                  </div>
                </div>

                {/* Metadata row */}
                <div className="flex items-center justify-between gap-2 p-3.5">
                  <div className="space-y-0.5 text-xs">
                    <p className="font-medium text-[var(--text-ink)]">
                      {evt.payAmountInr ? `₹${evt.payAmountInr} · ${evt.payType}` : evt.payType} ·{" "}
                      {spotsLeft === 0 ? "Full" : `${spotsLeft} spots left`}
                    </p>
                    <p className="text-[var(--text-ash)]">
                      {evt.dateLabel} · {evt.shiftLabel}
                    </p>
                  </div>
                  <Link
                    href={`/events/${evt.id}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-white"
                    aria-label={`Open ${evt.title}`}
                  >
                    →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Friends are going (opted-in friends only) */}
      {friendsEvents.length > 0 ? (
        <section className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-[var(--text-ink)]">
              Friends are going
            </h2>
            <Badge tone="neutral">Opted in only</Badge>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {friendsEvents.map((evt) => (
              <Link
                key={evt.id}
                href={`/events/${evt.id}`}
                className="min-w-[210px] rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-3"
              >
                <p className="truncate font-display text-sm font-medium">{evt.title}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-ash)]">
                  {evt.friendsGoing.join(", ")} opted in
                </p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </AppShell>
  );
}
