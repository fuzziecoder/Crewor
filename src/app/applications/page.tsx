"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { DEMO_APPLICATIONS } from "@/lib/data/demo-data";

export default function ApplicationsPage() {
  const [offerState, setOfferState] = useState<"pending" | "accepted" | "declined">("pending");

  return (
    <AppShell
      title="Applications & offers"
      subtitle="A seat is confirmed only after you accept the offer."
    >
      {DEMO_APPLICATIONS.map((app) => {
        const isSelected = app.status === "selected";
        return (
          <Card key={app.id} variant="paper" className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
                  {app.eventTitle}
                </h2>
                <p className="text-xs text-[var(--text-ash)]">
                  {app.roleTitle} · {app.payLabel}
                </p>
              </div>
              <Badge
                tone={
                  isSelected
                    ? offerState === "accepted"
                      ? "mint"
                      : "lime"
                    : app.status === "shortlisted"
                    ? "pink"
                    : "neutral"
                }
              >
                {isSelected && offerState === "accepted"
                  ? "confirmed"
                  : isSelected && offerState === "declined"
                  ? "declined"
                  : app.status}
              </Badge>
            </div>

            {isSelected && offerState === "pending" ? (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button onClick={() => setOfferState("accepted")}>Accept offer</Button>
                <Button variant="secondary" onClick={() => setOfferState("declined")}>
                  Decline
                </Button>
              </div>
            ) : null}

            {isSelected && offerState === "accepted" ? (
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
