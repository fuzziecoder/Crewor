"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import {
  DynamicApplyForm,
  type ApplyFormField,
} from "@/components/events/dynamic-apply-form";
import type { LiveEvent } from "@/lib/events/types";
import {
  useAcceptedEvents,
  useFollowedAgencies,
  useSavedEvents,
} from "@/lib/hooks/use-client-prefs";

export function EventDetailClient({
  event,
  formFields = [],
  alreadyApplied = false,
  applicationStatus = null,
}: {
  event: LiveEvent;
  formFields?: ApplyFormField[];
  alreadyApplied?: boolean;
  applicationStatus?: string | null;
}) {
  const [applied, setApplied] = useState(alreadyApplied);
  const [currentStatus, setCurrentStatus] = useState<string | null>(applicationStatus);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const { isSaved, toggleSave } = useSavedEvents();
  const { isFollowing, toggleFollow } = useFollowedAgencies();
  const { isAccepted, getSpotsLeft } = useAcceptedEvents();
  const saved = isSaved(event.id);
  const following = isFollowing(event.agency);
  const confirmedByYou = isAccepted(event.id);
  const spotsLeft = getSpotsLeft(event.id, event.headcount, event.confirmedCount);
  const isFull = spotsLeft === 0;

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (navigator.share) {
      try {
        await navigator.share({ title: event.title, url });
      } catch {
        // user cancelled share
      }
    } else if (navigator.clipboard && url) {
      await navigator.clipboard.writeText(url);
    }
  }

  return (
    <div className="bg-crewor-app mx-auto flex min-h-dvh w-full max-w-md flex-col pb-24 lg:max-w-4xl lg:px-6 lg:pt-6">
      {/* Full-bleed TripGlide-style cover hero */}
      <div className="relative h-64 w-full overflow-hidden lg:h-72 lg:rounded-[28px]" style={{ background: event.coverGradient }}>
        {event.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverImageUrl}
            alt={event.title}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="pt-safe relative z-10 flex items-center justify-between px-4">
          <Link
            href="/events"
            aria-label="Back"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-paper)] text-[var(--text-ink)]"
          >
            ←
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Share event"
              onClick={handleShare}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-paper)] text-xs font-medium text-[var(--text-ink)]"
            >
              ↗
            </button>
            <button
              type="button"
              aria-label={saved ? "Unsave event" : "Save event"}
              onClick={() => toggleSave(event.id)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-paper)]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? "#1A1E1F" : "none"} stroke="#1A1E1F" strokeWidth="2">
                <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Overlapping rounded bottom sheet */}
      <div className="relative -mt-8 flex-1 space-y-4 rounded-t-[28px] bg-[var(--surface-canvas)] px-4 pt-5">
        <div className="space-y-1">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="lime">
              {event.payAmountInr ? `₹${event.payAmountInr} · ${event.payType}` : event.payType}
            </Badge>
            <Badge tone={isFull ? "pink" : "neutral"}>
              {isFull ? "Full · 0 spots left" : `${spotsLeft} spots left`}
            </Badge>
          </div>
          <h1 className="font-display pt-1 text-2xl leading-tight font-medium text-[var(--text-ink)]">
            {event.title}
          </h1>
          <p className="text-xs text-[var(--text-ash)]">{event.venue}, {event.city}</p>
        </div>

        <Card variant="paper" className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-[var(--text-ash)]">Date</p>
            <p className="font-medium">{event.dateLabel}</p>
          </div>
          <div>
            <p className="text-[var(--text-ash)]">Shift</p>
            <p className="font-medium">{event.shiftLabel}</p>
          </div>
          <div>
            <p className="text-[var(--text-ash)]">Role</p>
            <p className="font-medium">{event.roleTitle}</p>
          </div>
          <div>
            <p className="text-[var(--text-ash)]">Dress code</p>
            <p className="font-medium">{event.dressCode}</p>
          </div>
        </Card>

        <Card variant="paper" className="space-y-2 text-xs">
          <p className="font-medium text-[var(--text-ink)]">About & benefits</p>
          <p className="leading-relaxed text-[var(--text-ash)]">{event.description}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {event.benefits.map((b) => (
              <Badge key={b} tone="neutral">{b}</Badge>
            ))}
          </div>
          <a
            href={event.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex pt-1 font-medium text-[var(--text-ink)] underline"
          >
            Open venue map →
          </a>
        </Card>

        {/* Application requirements preview */}
        {formFields.length > 0 ? (
          <Card variant="paper" className="space-y-2 text-xs">
            <p className="font-medium text-[var(--text-ink)]">
              Application requirements ({formFields.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {formFields.map((f) => (
                <Badge key={f.fieldKey} tone="neutral">
                  {f.label}{f.required ? " *" : ""}
                </Badge>
              ))}
            </div>
          </Card>
        ) : null}

        {/* Agency profile with Follow */}
        <Card variant="paper" className="flex items-center justify-between gap-2">
          <Link
            href={event.agencyId ? `/agencies/${event.agencyId}` : "#"}
            className="min-w-0 transition hover:opacity-80"
          >
            <p className="truncate text-xs font-medium text-[var(--text-ink)] hover:underline">
              {event.agency} {event.agencyVerified ? "· Verified ✓" : ""}
            </p>
            <p className="text-[11px] text-[var(--text-ash)]">
              View agency profile →
            </p>
          </Link>
          <Button
            variant={following ? "secondary" : "primary"}
            onClick={() => toggleFollow(event.agency)}
            className="px-3.5 py-1.5 text-xs"
          >
            {following ? "Following" : "Follow"}
          </Button>
        </Card>
      </div>

      {/* Sticky Apply CTA */}
      <div className="pb-safe fixed right-0 bottom-0 left-0 z-40 mx-auto w-full max-w-md border-t border-[var(--border-hairline)] bg-[var(--surface-paper)]/95 px-4 pt-3 backdrop-blur-md lg:max-w-4xl lg:rounded-t-[20px]">
        {currentStatus && ["shortlisted", "selected", "confirmed"].includes(currentStatus) ? (
          <Link
            href="/schedule"
            className="flex w-full items-center justify-center rounded-full bg-[var(--accent-volt)] py-3.5 text-sm font-semibold text-[var(--surface-obsidian)] transition hover:brightness-95"
          >
            {currentStatus === "confirmed"
              ? "Confirmed ✓ · Open QR Pass in Shifts →"
              : currentStatus === "selected"
              ? "Selected ✓ · Open QR Pass in Shifts →"
              : "Shortlisted · Open QR Pass in Shifts →"}
          </Link>
        ) : (
          <Button
            fullWidth
            onClick={() => setShowApplyForm(true)}
            disabled={applied || confirmedByYou || isFull}
            className="py-3.5"
          >
            {confirmedByYou
              ? "Confirmed ✓"
              : isFull
              ? "Full · Waitlist only"
              : currentStatus === "rejected"
              ? "Not selected"
              : currentStatus === "waitlisted"
              ? "Waitlisted"
              : applied
              ? "Applied ✓ (awaiting review)"
              : "Apply · ₹0 fee"}
          </Button>
        )}
      </div>

      {showApplyForm ? (
        <DynamicApplyForm
          eventId={event.id}
          eventTitle={event.title}
          fields={formFields}
          onClose={() => setShowApplyForm(false)}
          onSubmitted={() => {
            setShowApplyForm(false);
            setApplied(true);
            setCurrentStatus("applied");
          }}
        />
      ) : null}
    </div>
  );
}
