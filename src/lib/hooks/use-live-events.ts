"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/client";

// Module-level cache for instant 0ms paint when navigating between screens
let cachedEvents: LiveEvent[] | null = null;
let inflightPromise: Promise<LiveEvent[]> | null = null;

async function fetchPublishedEvents(): Promise<LiveEvent[]> {
  if (!inflightPromise) {
    // Always bypass HTTP cache so accepted counts & spots left stay live immediately
    inflightPromise = fetch("/api/events", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as { events?: LiveEvent[]; error?: string };
        if (!res.ok) {
          throw new Error(data.error || "Could not load events.");
        }
        const list = Array.isArray(data.events) ? data.events : [];
        cachedEvents = list;
        return list;
      })
      .finally(() => {
        inflightPromise = null;
      });
  }
  return inflightPromise;
}

/**
 * Fast, real-time live events hook:
 * 1. Paints immediately from in-memory cache if available (0ms perceived load).
 * 2. Revalidates from `/api/events` and refreshes on tab focus / visibilitychange.
 * 3. Subscribes to a single debounced Realtime listener on `public.events` (3s debounce).
 */
export function useLiveEvents() {
  const [events, setEvents] = useState<LiveEvent[]>(() => cachedEvents ?? []);
  const [loading, setLoading] = useState<boolean>(() => cachedEvents === null);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await fetchPublishedEvents();
      setEvents(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();

    const handleFocus = () => {
      void load();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void load();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    // Subscribe only to public.events with a 3s debounce so bulk edits don't spam refetches.
    let cleanupRealtime: (() => void) | undefined;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel("realtime-published-events")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "events" },
          () => {
            if (debounceRef.current) window.clearTimeout(debounceRef.current);
            debounceRef.current = window.setTimeout(() => {
              void load();
            }, 1000);
          }
        )
        .subscribe();

      cleanupRealtime = () => {
        if (debounceRef.current) window.clearTimeout(debounceRef.current);
        void supabase.removeChannel(channel);
      };
    } catch {
      // Realtime optional fallback — focus/visibility + initial fetch still work
    }

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      cleanupRealtime?.();
    };
  }, [load]);

  const refresh = useCallback(() => load(), [load]);

  return { events, loading, error, refresh };
}
