"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DEMO_APPLICATIONS, DEMO_EVENTS } from "@/lib/data/demo-data";
import { useAcceptedEvents } from "@/lib/hooks/use-client-prefs";

export default function ApplicationsPage() {
  const [declinedIds, setDeclinedIds] = useState<string[]>([]);
  const { isAccepted, acceptEvent, getSpotsLeft } = useAcceptedEvents();

  return (
    <AppShell
      title="Applications & offers"
      subtitle="A seat is confirmed only after you accept the offer."
    >
      {DEMO_APPLICATIONS.map((app) => {
        const isSelected = app.status === "selected";
        const accepted = isAccepted(app.eventId);
        const declined = declinedIds.includes(app.eventId);
        const event = DEMO_EVENTS.find((e) => e.id === app.eventId);
        const spotsLeft = event
          ? getSpotsLeft(event.id, event.headcount, event.confirmedCount)
          : 0;
        const isFull = spotsLeft === 0 && !accepted;

        return (
          <Card key={app.id} variant="paper" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
                  {app.eventTitle}
                </h2>
                <p className="text-xs text-[var(--text-ash)]">
                  {app.roleTitle} · {app.payLabel}
                  {event ? ` · ${spotsLeft === 0 ? "Full" : `${spotsLeft} spots left`}` : ""}
                </p>
              </div>
              <Badge
                tone={
                  isSelected
                    ? accepted
                      ? "mint"
                      : declined
                      ? "pink"
                      : "lime"
                    : app.status === "shortlisted"
                    ? "pink"
                    : "neutral"
                }
              >
                {isSelected && accepted
                  ? "confirmed"
                  : isSelected && declined
                  ? "declined"
                  : app.status}
              </Badge>
            </div>

            {isSelected && !accepted && !declined ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button disabled={isFull} onClick={() => acceptEvent(app.eventId)}>
                  {isFull ? "Position full" : "Accept offer"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setDeclinedIds((prev) => [...prev, app.eventId])}
                >
                  Decline
                </Button>
              </div>
            ) : null}

            {isSelected && accepted ? (
              <div className="flex gap-2 pt-1 text-xs">
                <Link href={`/events/${app.eventId}/group`} className="font-medium underline">
                  Open private event group →
                </Link>
              </div>
            ) : null}
          </Card>
        );
      })}
    </AppShell>
  );
}
