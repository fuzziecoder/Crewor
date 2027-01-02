"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { InteractiveEventsMap, type MapPinEvent } from "@/components/map/interactive-events-map";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useAcceptedEvents, useSavedEvents } from "@/lib/hooks/use-client-prefs";
import { useLiveEvents } from "@/lib/hooks/use-live-events";

// Reference city centers (used only when an event's venue has no explicit lat/lng or map URL coordinates)
const CITY_CENTERS: Record<string, [number, number]> = {
  chennai: [13.0827, 80.2707],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  mumbai: [19.076, 72.8777],
  hyderabad: [17.385, 78.4867],
  delhi: [28.6139, 77.209],
  "new delhi": [28.6139, 77.209],
  kochi: [9.9312, 76.2673],
  coimbatore: [11.0168, 76.9558],
  pune: [18.5204, 73.8567],
  kolkata: [22.5726, 88.3639],
  jaipur: [26.9124, 75.7873],
  ahmedabad: [23.0225, 72.5714],
  madurai: [9.9252, 78.1198],
  trichy: [10.7905, 78.7047],
  salem: [11.6643, 78.146],
};

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 10) / 10;
}

export default function MapPage() {
  const { events: allEvents, loading } = useLiveEvents();
  const { isSaved, toggleSave } = useSavedEvents();
  const { getSpotsLeft } = useAcceptedEvents();

  const [cityFilter, setCityFilter] = useState("All cities");
  const [selectedId, setSelectedId] = useState<string>("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const cityOptions = useMemo(() => {
    const unique = Array.from(new Set(allEvents.map((e) => e.city).filter(Boolean))).sort();
    return ["All cities", ...unique];
  }, [allEvents]);

  const mappedEvents = useMemo(() => {
    const filtered = allEvents.filter(
      (e) => e.category !== "community" && (cityFilter === "All cities" || e.city === cityFilter)
    );

    const list = filtered.map((evt, idx) => {
      let lat = evt.lat ?? null;
      let lng = evt.lng ?? null;
      if (lat === null || lng === null) {
        const center = CITY_CENTERS[evt.city.trim().toLowerCase()] ?? [12.9716, 77.5946];
        // Slight deterministic spiral offset so multiple events in the same city stay clickable
        const angle = idx * 1.4;
        const radius = 0.008 + (idx % 4) * 0.006;
        lat = center[0] + Math.sin(angle) * radius;
        lng = center[1] + Math.cos(angle) * radius;
      }
      const distance = userCoords
        ? haversineKm(userCoords.lat, userCoords.lng, lat, lng)
        : null;
      const spotsLeft = getSpotsLeft(evt.id, evt.headcount, evt.confirmedCount);
      return { evt, lat, lng, distance, spotsLeft };
    });

    if (userCoords) {
      list.sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));
    }
    return list;
  }, [allEvents, cityFilter, userCoords, getSpotsLeft]);

  const pins: MapPinEvent[] = useMemo(
    () =>
      mappedEvents.map(({ evt, lat, lng, spotsLeft }) => ({
        id: evt.id,
        title: evt.title,
        agency: evt.agency,
        city: evt.city,
        lat,
        lng,
        payLabel: evt.payAmountInr ? `₹${evt.payAmountInr}` : evt.payType,
        spotsLeft,
      })),
    [mappedEvents]
  );

  const selected =
    mappedEvents.find((item) => item.evt.id === selectedId) ?? mappedEvents[0];

  function handleNearMe() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  return (
    <AppShell
      title="Explore Map"
      subtitle="Live location-based shifts powered by OpenStreetMap (no API key needed)."
    >
      {/* Filters strip */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by city"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)]"
        >
          {cityOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleNearMe}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
            userCoords
              ? "bg-[var(--surface-obsidian)] text-[var(--accent-volt)]"
              : "border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
          }`}
        >
          {locating ? "Locating..." : userCoords ? "Sorted nearest ✓" : "Near me"}
        </button>
        <span className="ml-auto text-xs text-[var(--text-ash)]">
          {mappedEvents.length} open event{mappedEvents.length === 1 ? "" : "s"}
        </span>
      </div>

      {loading ? (
        <Card variant="paper" className="py-12 text-center text-xs text-[var(--text-ash)]">
          Loading live events on map...
        </Card>
      ) : !selected ? (
        <EmptyState
          title="No published events on the map yet"
          description="As soon as a verified agency publishes an event, its live pin appears right here."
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
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Interactive OpenStreetMap with green-bordered logo pins */}
          <div className="h-[360px] lg:col-span-7 lg:h-[560px]">
            <InteractiveEventsMap
              pins={pins}
              selectedId={selected.evt.id}
              onSelect={(id) => setSelectedId(id)}
            />
          </div>

          {/* Right detail panel matching the reference card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-paper)]">
              {/* Crewor obsidian & volt accent banner */}
              <div className="flex items-center justify-center gap-2 bg-[var(--surface-obsidian)] py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-volt)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-volt)]" />
                <span>Active Opportunities</span>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={selected.evt.agencyId ? `/agencies/${selected.evt.agencyId}` : `/events/${selected.evt.id}`}
                    className="flex min-w-0 items-center gap-3 hover:opacity-80"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-obsidian)] font-display text-lg font-semibold text-white">
                      {selected.evt.agency.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-semibold text-[var(--text-ink)]">
                        {selected.evt.agency}
                      </h2>
                      <p className="truncate text-xs text-[var(--text-ash)]">
                        @{selected.evt.agencyHandle || selected.evt.agency.toLowerCase().replace(/[^a-z0-9]+/g, ".")}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={isSaved(selected.evt.id) ? "Unsave" : "Save"}
                    onClick={() => toggleSave(selected.evt.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)]"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill={isSaved(selected.evt.id) ? "#111315" : "none"} stroke="#111315" strokeWidth="2">
                      <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
                    </svg>
                  </button>
                </div>

                {/* Metadata rows */}
                <div className="space-y-2 text-xs text-[var(--text-ink)]">
                  <p>
                    <span className="text-[var(--text-ash)]">Category:</span>{" "}
                    <span className="font-medium capitalize">{selected.evt.category}</span>
                  </p>
                  <p>
                    <span className="text-[var(--text-ash)]">Location:</span>{" "}
                    <span className="font-medium">
                      {selected.evt.venue}, {selected.evt.city}
                      {selected.distance !== null ? ` · ${selected.distance} km away` : ""}
                    </span>
                  </p>
                  <p>
                    <span className="text-[var(--text-ash)]">Shift:</span>{" "}
                    <span className="font-medium">
                      {selected.evt.dateLabel} · {selected.evt.shiftLabel}
                    </span>
                  </p>
                  {selected.evt.description ? (
                    <p className="line-clamp-3 text-[var(--text-ash)]">
                      {selected.evt.description}
                    </p>
                  ) : null}
                </div>

                {/* Open positions card */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--text-ink)]">
                    Open position ({selected.spotsLeft} spots left):
                  </p>
                  <div className="space-y-2.5 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3.5">
                    <p className="font-display text-sm font-medium text-[var(--text-ink)]">
                      {selected.evt.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="lime">
                        {selected.evt.payAmountInr
                          ? `₹${selected.evt.payAmountInr} · ${selected.evt.payType}`
                          : selected.evt.payType}
                      </Badge>
                      <Badge tone="neutral">{selected.evt.roleTitle}</Badge>
                      {typeof selected.evt.maleHeadcount === "number" ||
                      typeof selected.evt.femaleHeadcount === "number" ? (
                        <Badge tone="neutral">
                          {typeof selected.evt.maleHeadcount === "number"
                            ? `♂ ${Math.max(0, selected.evt.maleHeadcount - (selected.evt.maleAccepted ?? 0))} `
                            : ""}
                          {typeof selected.evt.femaleHeadcount === "number"
                            ? `♀ ${Math.max(0, selected.evt.femaleHeadcount - (selected.evt.femaleAccepted ?? 0))}`
                            : ""}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        href={`/events/${selected.evt.id}`}
                        className="flex-1 rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-center text-xs font-medium text-white hover:opacity-90"
                      >
                        View &amp; Apply →
                      </Link>
                      <a
                        href={selected.evt.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-[var(--border-hairline)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
                      >
                        Directions
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
