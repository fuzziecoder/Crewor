"use client";

import { useCallback, useEffect, useState } from "react";
import type { LiveEvent } from "@/lib/events/types";
import { createClient } from "@/lib/supabase/client";

/**
 * Loads live published events from Supabase via `/api/events` and stays
 * synchronized in REAL TIME using Supabase Realtime `postgres_changes`.
 */
export function useLiveEvents() {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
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
    load();

    // Subscribe to realtime inserts/updates/deletes on public.events
    let cleanup: (() => void) | undefined;
    try {
      const supabase = createClient();
      const channel = supabase
        .channel("realtime-published-events")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "events" },
          () => {
            void load();
          }
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "positions" },
          () => {
            void load();
          }
        )
        .subscribe();

      cleanup = () => {
        void supabase.removeChannel(channel);
      };
    } catch {
      // If Realtime browser client cannot initialize, initial fetch still works
    }

    return () => {
      cleanup?.();
    };
  }, [load]);

  return { events, loading, error, refresh: load };
}
