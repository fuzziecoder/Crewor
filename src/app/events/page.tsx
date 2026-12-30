"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, useResolvedAppRole } from "@/components/layout/app-shell";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { INDIAN_CITIES } from "@/components/ui/city-select";
import { DEMO_EVENTS, type DemoCategory, type ListingTab } from "@/lib/data/demo-data";
import { useAcceptedEvents, useSavedEvents } from "@/lib/hooks/use-client-prefs";

type SwitchTab = "all" | ListingTab;

const SWIGGY_TABS: Array<{
  value: SwitchTab;
  label: string;
  badge?: string;
  icon: "all" | "paid" | "unpaid" | "ngo" | "cause";
}> = [
  { value: "all", label: "All", icon: "all" },
  { value: "paid", label: "Paid", badge: "₹ Pay", icon: "paid" },
  { value: "unpaid", label: "Unpaid", icon: "unpaid" },
  { value: "ngo", label: "NGO", icon: "ngo" },
  { value: "for_cause", label: "For Cause", icon: "cause" },
];

const CHIPS: Array<{ value: "all" | DemoCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "weddings", label: "Weddings" },
  { value: "tech", label: "Tech" },
  { value: "concerts", label: "Concerts" },
  { value: "corporate", label: "Corporate" },
  { value: "catering", label: "Catering" },
  { value: "sports", label: "Sports" },
];

function TabIcon({ icon, active }: { icon: (typeof SWIGGY_TABS)[number]["icon"]; active: boolean }) {
  const stroke = active ? "#111315" : "#6B7280";
  switch (icon) {
    case "paid":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="3" fill={active ? "#DCFCE7" : "none"} />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case "unpaid":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="8" fill={active ? "#DCFCE7" : "none"} />
          <path d="M12 8v4l2.5 2" />
        </svg>
      );
    case "ngo":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" fill={active ? "#DCFCE7" : "none"} />
        </svg>
      );
    case "cause":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M5 10c0 4 3 7 7 7s7-3 7-7c0-2-1.5-4-3.5-4-1.5 0-2.5.8-3.5 2-1-1.2-2-2-3.5-2C6.5 6 5 8 5 10Z" fill={active ? "#DCFCE7" : "none"} />
        </svg>
      );
    default:
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="7" height="7" rx="2" fill={active ? "#DCFCE7" : "none"} />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </svg>
      );
  }
}

export default function HomePage() {
  const [city, setCity] = useState("All cities");
  const [activeTab, setActiveTab] = useState<SwitchTab>("all");
  const [category, setCategory] = useState<"all" | DemoCategory>("all");
  const [showBanner, setShowBanner] = useState(true);
  const { isSaved, toggleSave } = useSavedEvents();
  const { getSpotsLeft } = useAcceptedEvents();
  const userRole = useResolvedAppRole();

  const events = useMemo(() => {
    return DEMO_EVENTS.filter((e) => {
      if (activeTab !== "all" && e.listingTab !== activeTab) return false;
      if (city !== "All cities" && e.city !== city) return false;
      if (category !== "all" && e.category !== category) return false;
      return true;
    });
  }, [city, category, activeTab]);

  const friendsEvents = useMemo(
    () => events.filter((e) => e.friendsGoing.length > 0),
    [events]
  );

  return (
    <AppShell
      rightSlot={
        <div className="flex items-center gap-1.5">
          {userRole === "agency" ? (
            <Link
              href="/agency"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-obsidian)] px-3 py-1.5 text-[11px] font-medium text-white"
            >
              Agency →
            </Link>
          ) : (
            <Link
              href="/schedule"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-ink)]"
            >
              My Shifts
            </Link>
          )}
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
      {/* Top row: City selector + Search pill on desktop */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2 lg:justify-start lg:gap-4">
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
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] lg:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111315" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </Link>
        </div>

        <Link
          href="/search"
          className="flex items-center justify-between rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] py-1.5 pr-1.5 pl-4 text-sm text-[var(--text-ash)] lg:w-96"
        >
          <span>Search shifts, venues, roles...</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-white">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
            </svg>
          </span>
        </Link>
      </div>

      {/* Swiggy-style category switcher tabs: compact on both mobile and desktop */}
      <div className="flex w-fit max-w-full gap-1.5 overflow-x-auto border-b border-[var(--border-hairline)] pt-1 pb-0">
        {SWIGGY_TABS.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={`relative flex w-[76px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-t-[18px] border border-b-0 px-2 pt-2.5 pb-2 transition ${
                active
                  ? "border-[var(--surface-obsidian)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-bone)]/70 text-[var(--text-ash)] hover:bg-[var(--surface-paper)]"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <TabIcon icon={tab.icon} active={active} />
                {tab.badge ? (
                  <span className="absolute -bottom-1.5 rounded-full bg-[var(--surface-obsidian)] px-1.5 py-[1px] text-[8px] font-semibold whitespace-nowrap text-[var(--accent-volt)]">
                    {tab.badge}
                  </span>
                ) : null}
              </div>
              <span className={`mt-1 text-[11px] whitespace-nowrap ${active ? "font-semibold" : "font-medium"}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dismissible soft mint green banner */}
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

      {/* Secondary category chips */}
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
          title="No listings in this tab"
          description="Try switching city or category chip to see open opportunities."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => {
            const saved = isSaved(evt.id);
            const spotsLeft = getSpotsLeft(evt.id, evt.headcount, evt.confirmedCount);
            return (
              <article
                key={evt.id}
                className="overflow-hidden rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)]"
              >
                <div
                  className="relative flex h-40 flex-col justify-between p-3.5 text-white"
                  style={{ background: evt.coverGradient }}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium capitalize backdrop-blur-md">
                      {evt.listingTab.replace("_", " ")}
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

                  <div>
                    <p className="text-[11px] opacity-85">
                      {evt.city} · {evt.agency} {evt.agencyVerified ? "✓" : ""}
                    </p>
                    <h3 className="font-display text-lg leading-tight font-medium">{evt.title}</h3>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3.5">
                  <div className="space-y-0.5 text-xs">
                    <p className="font-medium text-[var(--text-ink)]">
                      {evt.payAmountInr ? `₹${evt.payAmountInr} · ${evt.payType}` : evt.payType.replace("_", " ")} ·{" "}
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
          <div className="flex gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-3">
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
