"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/primitives";

export function EventStatusControls({
  eventId,
  initialStatus,
  initialPaused = false,
}: {
  eventId: string;
  initialStatus: string;
  initialPaused?: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [paused, setPaused] = useState(initialPaused);
  const [busy, setBusy] = useState(false);

  async function patchEvent(payload: { status?: "draft" | "published" | "closed"; isPaused?: boolean }) {
    setBusy(true);
    try {
      const res = await fetch(`/api/agency/events/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      if (payload.status) setStatus(payload.status);
      if (payload.isPaused !== undefined) setPaused(payload.isPaused);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Badge tone={status === "published" ? "lime" : status === "closed" ? "pink" : "neutral"}>
        {status === "published" ? "Live" : status}
      </Badge>
      {paused ? <Badge tone="pink">Paused</Badge> : null}

      {status !== "closed" ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() => void patchEvent({ isPaused: !paused })}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)] disabled:opacity-50"
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void patchEvent({ status: "closed" })}
            className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700 transition hover:border-red-400 disabled:opacity-50"
          >
            Close
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void patchEvent({ status: "published", isPaused: false })}
          className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)] disabled:opacity-50"
        >
          Reopen
        </button>
      )}
    </div>
  );
}
