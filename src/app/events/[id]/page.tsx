"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, EmptyState } from "@/components/ui/primitives";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const event = DEMO_EVENTS.find((e) => e.id === params.id);
  const [applied, setApplied] = useState(false);

  if (!event) {
    return (
      <AppShell title="Event not found">
        <EmptyState
          title="We couldn't find this event"
          description="It may have closed or been removed."
          action={
            <Link href="/events" className="text-xs font-medium underline">
              Back to events
            </Link>
          }
        />
      </AppShell>
    );
  }

  const seatsLeft = event.headcount - event.confirmedCount;

  return (
    <AppShell
      title={event.title}
      subtitle={`${event.agency} ${event.agencyVerified ? "· Verified ✓" : ""}`}
    >
      <div className="flex flex-wrap gap-2">
        <Badge tone={event.isVolunteer ? "mint" : "lime"}>
          {event.payAmountInr ? `₹${event.payAmountInr} · ${event.payType}` : event.payType.replace("_", " ")}
        </Badge>
        <Badge tone="neutral">{event.category}</Badge>
        <Badge tone="ink">{seatsLeft} seats left</Badge>
      </div>

      <Card variant="glass" className="space-y-2 text-sm">
        <p>{event.description}</p>
        <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
          <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
            <p className="text-[var(--text-ash)]">Date</p>
            <p className="font-medium">{event.dateLabel}</p>
          </div>
          <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
            <p className="text-[var(--text-ash)]">Shift</p>
            <p className="font-medium">{event.shiftLabel}</p>
          </div>
          <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
            <p className="text-[var(--text-ash)]">Role</p>
            <p className="font-medium">{event.roleTitle}</p>
          </div>
          <div className="rounded-[10px] bg-[var(--surface-paper)] p-2.5">
            <p className="text-[var(--text-ash)]">Team leader</p>
            <p className="font-medium">{event.teamLeader}</p>
          </div>
        </div>
      </Card>

      <Card variant="paper" className="space-y-2 text-xs">
        <p className="font-medium text-[var(--text-ink)]">Venue & Map</p>
        <p className="text-[var(--text-ash)]">{event.venue}, {event.city}</p>
        <a
          href={event.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex text-xs font-medium text-[var(--text-ink)] underline"
        >
          Open in Google Maps →
        </a>
        <div className="pt-2">
          <p className="font-medium text-[var(--text-ink)]">Dress code</p>
          <p className="text-[var(--text-ash)]">{event.dressCode}</p>
        </div>
        <div className="pt-1">
          <p className="font-medium text-[var(--text-ink)]">Benefits</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {event.benefits.map((b) => (
              <Badge key={b} tone="pink">{b}</Badge>
            ))}
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-2">
        <Button fullWidth onClick={() => setApplied(true)} disabled={applied}>
          {applied ? "Applied ✓ (Offer confirmation required)" : "Apply in one tap (₹0)"}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/events/${event.id}/group`}
            className="flex items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-paper)] px-3 py-2 text-xs font-medium"
          >
            Event group
          </Link>
          <Link
            href={`/events/${event.id}/report`}
            className="flex items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-paper)] px-3 py-2 text-xs font-medium"
          >
            Report issue
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
