"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

interface LiveApplicationRow {
  id: string;
  event_id: string;
  status: string;
  qr_pass_code?: string | null;
  created_at: string;
  events?: { title?: string; city?: string; pay_type?: string } | Array<{ title?: string; city?: string; pay_type?: string }> | null;
  positions?: { title?: string; pay_amount_inr?: number | null } | Array<{ title?: string; pay_amount_inr?: number | null }> | null;
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<LiveApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    function loadApplications() {
      fetch("/api/applications", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : { applications: [] }))
        .then((data: { applications?: LiveApplicationRow[] }) => {
          if (!cancelled) setApplications(data.applications ?? []);
        })
        .catch(() => {
          if (!cancelled) setApplications([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }
    loadApplications();
    const onFocus = () => loadApplications();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return (
    <AppShell
      title="Applications & offers"
      subtitle="Live statuses synced with each agency."
    >
      {loading ? (
        <Card variant="paper" className="py-6 text-center text-xs text-[var(--text-ash)]">
          Loading your applications...
        </Card>
      ) : applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Apply to a published event and track your live shortlist, offer, and QR pass status here."
          action={
            <Link
              href="/events"
              className="inline-flex items-center justify-center rounded-full bg-[var(--accent-volt)] px-4 py-2 text-xs font-semibold text-[var(--surface-obsidian)]"
            >
              Browse events
            </Link>
          }
        />
      ) : (
        applications.map((app) => {
          const evt = Array.isArray(app.events) ? app.events[0] : app.events;
          const pos = Array.isArray(app.positions) ? app.positions[0] : app.positions;
          const hasPass = ["shortlisted", "selected", "confirmed"].includes(app.status);
          return (
            <Card key={app.id} variant="paper" className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-medium text-[var(--text-ink)]">
                    {evt?.title || "Event"}
                  </h2>
                  <p className="text-xs text-[var(--text-ash)]">
                    {pos?.title || "Crew"}
                    {pos?.pay_amount_inr ? ` · ₹${pos.pay_amount_inr}` : evt?.pay_type ? ` · ${evt.pay_type}` : ""}
                    {evt?.city ? ` · ${evt.city}` : ""}
                  </p>
                </div>
                <Badge
                  tone={
                    app.status === "confirmed"
                      ? "mint"
                      : app.status === "selected" || app.status === "shortlisted"
                      ? "lime"
                      : app.status === "rejected"
                      ? "pink"
                      : "neutral"
                  }
                >
                  {app.status}
                </Badge>
              </div>
              {hasPass ? (
                <div className="flex gap-3 pt-1 text-xs">
                  <Link href="/schedule" className="font-medium underline">
                    View QR Crew Pass in My Shifts →
                  </Link>
                </div>
              ) : null}
            </Card>
          );
        })
      )}
    </AppShell>
  );
}
