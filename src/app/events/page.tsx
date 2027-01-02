"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell, useResolvedAppRole } from "@/components/layout/app-shell";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { INDIAN_CITIES } from "@/components/ui/city-select";
import { type DemoCategory, type ListingTab } from "@/lib/data/demo-data";
import { useAcceptedEvents, useFollowedAgencies, useSavedEvents } from "@/lib/hooks/use-client-prefs";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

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
    // NGO & For Cause are hidden until enabled by admin feature flags (community_ngo / community_for_cause)
  ];

const CHIPS: Array<{ value: DemoCategory; label: string }> = [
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
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="5" width="20" height="14" rx="3" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case "unpaid":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 2" />
        </svg>
      );
    case "ngo":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
        </svg>
      );
    case "cause":
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M5 10c0 4 3 7 7 7s7-3 7-7c0-2-1.5-4-3.5-4-1.5 0-2.5.8-3.5 2-1-1.2-2-2-3.5-2C6.5 6 5 8 5 10Z" />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="7" height="7" rx="2" />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </svg>
      );
  }
}

export default function HomePage() {
  const [city, setCity] = useState("All cities");
  const [homeCity, setHomeCity] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SwitchTab>("all");
  const [selectedCategories, setSelectedCategories] = useState<DemoCategory[]>([]);
  const [showBanner, setShowBanner] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { isSaved, toggleSave } = useSavedEvents();
  const { isFollowing, toggleFollow } = useFollowedAgencies();
  const { getSpotsLeft } = useAcceptedEvents();
  const { events: liveEvents, loading: eventsLoading } = useLiveEvents();
  const userRole = useResolvedAppRole();

  const hasCustomCityRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/role", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { city?: string | null } | null) => {
        if (cancelled) return;
        const savedCity = data?.city?.trim() || null;
        if (savedCity) {
          setHomeCity(savedCity);
          if (!hasCustomCityRef.current) {
            setCity(savedCity);
          }
        }
      })
      .catch(() => {
        // Keep "All cities" fallback if profile city cannot be fetched
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cityOptions = useMemo(() => {
    if (homeCity && !INDIAN_CITIES.includes(homeCity as (typeof INDIAN_CITIES)[number])) {
      return [homeCity, ...INDIAN_CITIES];
    }
    return [...INDIAN_CITIES];
  }, [homeCity]);

  const isTempCityOverride = Boolean(homeCity && city !== homeCity);

  const normalizedQuery = query.trim().toLowerCase();

  const events = useMemo(() => {
    return liveEvents.filter((e) => {
      if (activeTab !== "all" && e.listingTab !== activeTab) return false;
      if (city !== "All cities" && e.city !== city) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(e.category)) return false;
      if (normalizedQuery) {
        const haystack = [
          e.title,
          e.roleTitle,
          e.agency,
          e.venue,
          e.city,
          e.category,
          e.description,
          ...e.benefits,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [liveEvents, city, selectedCategories, activeTab, normalizedQuery]);

  function toggleCategory(value: DemoCategory) {
    setSelectedCategories((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  }

  function focusSearch() {
    searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => searchInputRef.current?.focus(), 120);
  }

  function resetFilters() {
    setQuery("");
    setCity(homeCity ?? "All cities");
    hasCustomCityRef.current = false;
    setSelectedCategories([]);
    setActiveTab("all");
  }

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
          <button
            type="button"
            onClick={focusSearch}
            aria-label="Search shifts"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] transition hover:border-[var(--surface-obsidian)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111315" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
        </div>
      }
    >
      {/* Top row: Search pill on left + City selector on right on desktop */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] py-1.5 pr-1.5 pl-4 transition focus-within:border-[var(--surface-obsidian)] lg:w-96">
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shifts, venues, roles..."
            aria-label="Search shifts, venues, roles"
            className="w-full min-w-0 bg-transparent text-sm text-[var(--text-ink)] placeholder:text-[var(--text-ash)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-canvas)] text-xs font-semibold text-[var(--text-ink)] hover:bg-[var(--surface-bone)]"
            >
              ×
            </button>
          ) : null}
          <button
            type="button"
            onClick={focusSearch}
            aria-label="Run search"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-white"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 lg:justify-end lg:gap-4">
          <div className="text-left" dir="ltr">
            <p className="text-[11px] text-[var(--text-ash)]">
              {isTempCityOverride ? "Search location" : "Your location"}
            </p>
            <select
              aria-label="Select city for search"
              value={city}
              onChange={(e) => {
                hasCustomCityRef.current = true;
                setCity(e.target.value);
              }}
              className="font-display bg-transparent text-left text-lg font-medium text-[var(--text-ink)] focus:outline-none"
            >
              <option value="All cities">All cities</option>
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {isTempCityOverride ? (
              <p className="text-[10px] text-[var(--text-ash)]">
                Temporary filter ·{" "}
                <button
                  type="button"
                  onClick={() => {
                    hasCustomCityRef.current = false;
                    setCity(homeCity!);
                  }}
                  className="font-medium text-[var(--text-ink)] underline underline-offset-2"
                >
                  Back to {homeCity}
                </button>
              </p>
            ) : null}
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
      </div>

      {/* Category switcher tabs: compact, visible pill capsule matching the search bar */}
      <div
        role="tablist"
        aria-label="Listing type"
        className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-1"
      >
        {SWIGGY_TABS.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.value)}
              className={`relative flex shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 transition ${
                active
                  ? "border-[var(--surface-obsidian)] bg-[var(--accent-volt)] text-[var(--text-ink)]"
                  : "border-transparent bg-transparent text-[var(--text-ink)]/75 hover:bg-[var(--surface-bone)] hover:text-[var(--text-ink)]"
              }`}
            >
              <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center [&>svg]:h-3.5 [&>svg]:w-3.5">
                <TabIcon icon={tab.icon} active={active} />
              </span>
              <span className={`text-[11px] leading-none whitespace-nowrap ${active ? "font-semibold" : "font-medium"}`}>
                {tab.label}
              </span>
              {tab.badge ? (
                <span className="rounded-full bg-[var(--surface-obsidian)] px-1.5 py-[2px] text-[8px] leading-none font-semibold whitespace-nowrap text-[var(--accent-volt)]">
                  {tab.badge}
                </span>
              ) : null}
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

      {/* Multi-select category filter chips (.filter template with Crewor theme tokens) */}
      <form
        className="filter"
        aria-label="Filter by category"
        onReset={(e) => {
          e.preventDefault();
          setSelectedCategories([]);
        }}
      >
        <input
          className="btn"
          type="checkbox"
          name="categories"
          data-all="true"
          aria-label="All"
          checked={selectedCategories.length === 0}
          onChange={() => setSelectedCategories([])}
        />
        {CHIPS.map((chip) => (
          <input
            key={chip.value}
            className="btn"
            type="checkbox"
            name="categories"
            aria-label={chip.label}
            checked={selectedCategories.includes(chip.value)}
            onChange={() => toggleCategory(chip.value)}
          />
        ))}
        <input className="btn btn-square" type="reset" value="×" aria-label="Clear category filters" />
      </form>

      {/* For you / Live search results section */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="font-display text-lg font-medium text-[var(--text-ink)]">
          {normalizedQuery
            ? `Results (${events.length})`
            : "For you"}
        </h2>
        {(normalizedQuery || city !== "All cities" || selectedCategories.length > 0 || activeTab !== "all") ? (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[var(--text-ash)] underline hover:text-[var(--text-ink)]"
          >
            Clear filters
          </button>
        ) : (
          <span className="text-xs text-[var(--text-ash)]">{events.length} shifts</span>
        )}
      </div>

      {/* Latest Feed Carousel (mint card style with Live pill + crew spots + Join/View CTA) */}
      {!eventsLoading && events.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
              Latest shifts
            </h2>
            <span className="text-[11px] text-[var(--text-ash)]">Swipe →</span>
          </div>
          <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {events.slice(0, 6).map((evt, idx) => {
              const spotsLeft = getSpotsLeft(evt.id, evt.headcount, evt.confirmedCount);
              const palette = ["#E6F9D8", "#E9E3FF", "#FFF3C4", "#FCE7F3", "#DBEAFE"];
              const cardBg = palette[idx % palette.length];
              return (
                <div
                  key={`latest-${evt.id}`}
                  className="min-w-[270px] snap-start rounded-[22px] p-4 text-[#111315] sm:min-w-[300px]"
                  style={{ backgroundColor: cardBg }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 font-display text-base leading-snug font-medium">
                        {evt.title}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[#4B5563]">
                        @{evt.agency.toLowerCase().replace(/\s+/g, "_")} · {evt.city}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#111315]">
                      Live
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center -space-x-1.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#E6F9D8] bg-[#111315] text-[10px] font-semibold text-white">
                        {evt.agency.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#E6F9D8] bg-[#374151] text-[10px] font-semibold text-white">
                        C
                      </span>
                      <span className="flex h-7 items-center justify-center rounded-full border-2 border-[#E6F9D8] bg-[#111315] px-2 text-[10px] font-semibold text-white">
                        +{spotsLeft}
                      </span>
                    </div>
                    <Link
                      href={`/events/${evt.id}`}
                      className="rounded-full bg-[#111315] px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
                    >
                      {evt.payAmountInr ? `₹${evt.payAmountInr}` : "Apply"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {eventsLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          title={normalizedQuery ? `No results for "${query.trim()}"` : "No listings in this tab"}
          description="Try a different keyword, city, or category chip to see open opportunities."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-medium text-white"
            >
              Show all shifts
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => {
            const saved = isSaved(evt.id);
            const spotsLeft = getSpotsLeft(evt.id, evt.headcount, evt.confirmedCount);
            const hasCover = Boolean(evt.coverImageUrl);

            return (
              <article
                key={evt.id}
                className="flex flex-col justify-between gap-3 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-4 transition hover:border-[var(--surface-obsidian)]/40"
              >
                <div className="space-y-2.5">
                  {/* Agency handle row (@agency clickable profile + Follow pill) */}
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={evt.agencyId ? `/agencies/${evt.agencyId}` : `/events/${evt.id}`}
                      className="flex min-w-0 items-center gap-2 transition hover:opacity-80"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-[11px] font-semibold text-white">
                        {evt.agency.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate text-xs font-medium text-[var(--text-ink)] underline-offset-2 hover:underline">
                        @{evt.agencyHandle || evt.agency.toLowerCase().replace(/[^a-z0-9]+/g, ".")}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFollow(evt.agency)}
                      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                        isFollowing(evt.agency)
                          ? "border border-[var(--border-hairline)] bg-[var(--surface-bone)] text-[var(--text-ink)]"
                          : "bg-[var(--surface-obsidian)] text-white hover:opacity-90"
                      }`}
                    >
                      {isFollowing(evt.agency) ? "Following" : "+ Follow"}
                    </button>
                  </div>

                  {hasCover ? (
                    <div className="relative h-36 w-full overflow-hidden rounded-[14px] bg-[var(--surface-bone)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={evt.coverImageUrl!}
                        alt={evt.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-medium text-[#111315]">
                      {evt.payAmountInr ? `₹${evt.payAmountInr} · ${evt.payType}` : evt.payType.replace("_", " ")} · {evt.city}
                    </span>
                    <button
                      type="button"
                      aria-label={saved ? "Unsave event" : "Save event"}
                      onClick={() => toggleSave(evt.id)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)]"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill={saved ? "#111315" : "none"} stroke="#111315" strokeWidth="2">
                        <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
                      </svg>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg leading-snug font-medium text-[var(--text-ink)]">
                      {evt.title}
                    </h3>
                    <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-ash)]">
                      {evt.description || `${evt.roleTitle} at ${evt.venue} · ${evt.dateLabel} · ${evt.shiftLabel}`}
                    </p>
                  </div>
                </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {evt.userStatus && ["shortlisted", "selected", "confirmed"].includes(evt.userStatus) ? (
                      <Link
                        href="/schedule"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-semibold text-[#111315] transition hover:brightness-95"
                      >
                        <span>
                          {evt.userStatus === "shortlisted" ? "Shortlisted" : "Selected ✓"}
                        </span>
                      </Link>
                    ) : evt.userStatus === "applied" ? (
                      <Link
                        href={`/events/${evt.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-bone)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)]"
                      >
                        <span>Applied ✓</span>
                      </Link>
                    ) : evt.userStatus === "waitlisted" ? (
                      <Link
                        href={`/events/${evt.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-bone)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ash)]"
                      >
                        <span>Waitlisted</span>
                      </Link>
                    ) : evt.userStatus === "rejected" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-700">
                        Not selected
                      </span>
                    ) : (
                      <Link
                        href={`/events/${evt.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
                      >
                        <span aria-hidden="true">↳</span>
                        <span>View &amp; Apply</span>
                      </Link>
                    )}
                    <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-ash)]">
                      {typeof evt.maleHeadcount === "number" || typeof evt.femaleHeadcount === "number" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-bone)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-ink)]">
                          {typeof evt.maleHeadcount === "number" ? (
                            <span title="Male spots left">
                              ♂ {Math.max(0, evt.maleHeadcount - (evt.maleAccepted ?? 0))}
                            </span>
                          ) : null}
                          {typeof evt.femaleHeadcount === "number" ? (
                            <span title="Female spots left">
                              ♀ {Math.max(0, evt.femaleHeadcount - (evt.femaleAccepted ?? 0))}
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                      <span>{spotsLeft === 0 ? "Full" : `${spotsLeft} spots left`}</span>
                    </div>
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
