"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/client";

/**
 * Loads live published events from Supabase via cached `/api/events` and stays
 * fresh using a single debounced Realtime listener on `public.events`
 * (minimizes Supabase Free Tier connections & egress).
 */
export function useLiveEvents() {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  const load = useCallback(async (bypassCache = false) => {
    try {
      const res = await fetch("/api/events", {
        cache: bypassCache ? "no-store" : "default",
      });
      const data = (await res.json()) as { events?: LiveEvent[]; error?: string };
      if (!res.ok) {
        setError(data.error || "Could not load events.");
        return;
      }
      setEvents(Array.isArray(data.events) ? data.events : []);
      setError(null);
    } catch {
      setError("Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);

    // Subscribe only to public.events with a 3s debounce so bulk edits don't spam refetches.
    let cleanup: (() => void) | undefined;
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
              void load(true);
            }, 3000);
          }
        )
        .subscribe();

      cleanup = () => {
        if (debounceRef.current) window.clearTimeout(debounceRef.current);
        void supabase.removeChannel(channel);
      };
    } catch {
      // If Realtime browser client cannot initialize, initial fetch still works
    }

    return () => {
      cleanup?.();
    };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { events, loading, error, refresh };
}
