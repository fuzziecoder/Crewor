"use client";

import Image from "next/image";
import React, { useState } from "react";
import {
  formatIndianPhoneDisplay,
  type CardContactInfo,
} from "@/lib/profile/contact-reveal";

export interface WorkerProfileCardProps {
  name: string;
  city?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  skills?: string[];
  languages?: string[];
  ageVerified?: boolean;
  eventsCount?: number;
  hoursCount?: number;
  reliabilityLabel?: string;
  contact: CardContactInfo;
  saved?: boolean;
  onToggleSave?: () => void;
  topMeta?: string;
  badgeText?: string;
  compact?: boolean;
  footer?: React.ReactNode;
  className?: string;
}

function getInitials(name: string): string {
  const cleaned = name.trim() || "CW";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

/**
 * Option A — Aurora Light Worker / Volunteer Profile Card.
 * Styled with the exact Crewor login page palette:
 *   - Outer crisp paper frame (#FFFFFF, hairline #E6E8EB, rounded-[28px])
 *   - Aurora portrait backdrop (pink / lime / mint)
 *   - Mint 18+ verified check (#22C55E)
 *   - Obsidian action pill aesthetics (#1A1E1F)
 *
 * Security guarantee: When `contact.revealed` is false, this component never
 * renders real phone/email values — only blurred dummy placeholders.
 */
export function WorkerProfileCard({
  name,
  city,
  bio,
  avatarUrl,
  skills = [],
  languages = [],
  ageVerified = false,
  eventsCount = 0,
  hoursCount = 0,
  reliabilityLabel = "New",
  contact,
  saved = false,
  onToggleSave,
  topMeta,
  badgeText,
  compact = false,
  footer,
  className = "",
}: WorkerProfileCardProps) {
  const [imgError, setImgError] = useState(false);
  const displayName = name.trim() || "Crew Member";
  const initials = getInitials(displayName);
  const showPhoto = Boolean(avatarUrl) && !imgError;

  const statusPill =
    contact.state === "revealed"
      ? {
          label: "Shared",
          className: "bg-[var(--accent-mint-soft)] text-[#14532d]",
          note: "Visible to this event's organiser after selection.",
        }
      : {
          label: "Hidden",
          className: "bg-[var(--surface-bone)] text-[var(--text-ash)]",
          note: "Mobile number & email stay blurred until selected.",
        };

  return (
    <article
      className={`w-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)] ${
        compact ? "rounded-[24px] p-2" : "rounded-[28px] p-2.5"
      } ${className}`}
      style={{ boxShadow: "0 12px 32px -18px rgba(17, 19, 21, 0.14)" }}
    >
      {/* Portrait area with Crewor Aurora backdrop */}
      <div
        className={`bg-crewor-aurora relative w-full overflow-hidden ${
          compact
            ? "aspect-[4/3] max-h-[210px] rounded-[18px]"
            : "aspect-[4/4.05] rounded-[22px]"
        }`}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 50%, rgba(26,30,31,0.08) 100%)",
          }}
        />

        {showPhoto ? (
          <Image
            src={avatarUrl!}
            alt={`${displayName} profile photo`}
            fill
            sizes={compact ? "330px" : "(max-width: 640px) 100vw, 380px"}
            onError={() => setImgError(true)}
            className={compact ? "object-contain p-1" : "object-cover object-top"}
          />
        ) : (
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center gap-2 text-center ${
              compact ? "p-4" : "p-6"
            }`}
          >
            <div
              className={`flex items-center justify-center rounded-full border-2 border-white/80 bg-[var(--surface-obsidian)] font-display font-semibold text-[var(--accent-volt)] ${
                compact ? "h-16 w-16 text-xl" : "h-24 w-24 text-3xl"
              }`}
            >
              {initials}
            </div>
            <span className="rounded-full border border-white/70 bg-white/60 px-3 py-1 text-[11px] font-medium text-[var(--text-ink)] backdrop-blur-md">
              No photo uploaded yet
            </span>
          </div>
        )}

        {/* Top frosted glass pills */}
        <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1 text-[11px] font-medium text-[var(--text-ink)] backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                ageVerified ? "bg-[var(--accent-mint)]" : "bg-[var(--surface-obsidian)]/50"
              }`}
            />
            {badgeText ?? (ageVerified ? "18+ Verified" : "Crew Member")}
          </span>

          {onToggleSave ? (
            <button
              type="button"
              onClick={onToggleSave}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${displayName} from saved` : `Save ${displayName}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/85 bg-white/70 text-[var(--text-ink)] backdrop-blur-md transition hover:bg-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill={saved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </button>
          ) : topMeta ? (
            <span className="rounded-full border border-white/85 bg-white/70 px-2.5 py-1 text-[11px] font-medium text-[var(--text-ink)] backdrop-blur-md">
              {topMeta}
            </span>
          ) : null}
        </div>
      </div>

      {/* Card body */}
      <div className={compact ? "space-y-2 px-1.5 pt-2.5 pb-1" : "space-y-3 px-2 pt-3.5 pb-1.5"}>
        {/* Name, verified check, city */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <h3
                className={`truncate font-display font-semibold tracking-tight text-[var(--text-ink)] ${
                  compact ? "text-lg" : "text-xl"
                }`}
              >
                {displayName}
              </h3>
              {ageVerified ? (
                <span
                  title="18+ Age Verified"
                  aria-label="18+ Age Verified"
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-mint)] text-white"
                >
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              ) : null}
            </div>

            {city ? (
              <span className="shrink-0 rounded-full bg-[var(--surface-bone)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-ink)]">
                {city}
              </span>
            ) : null}
          </div>

          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-ash)]">
            {bio?.trim()
              ? bio.trim()
              : "Event crew member ready for verified shifts."}
          </p>

          {languages.length > 0 ? (
            <p className="text-[11px] font-medium text-[var(--text-ink)]/75">
              Speaks: {languages.slice(0, 4).join(", ")}
              {languages.length > 4 ? ` +${languages.length - 4}` : ""}
            </p>
          ) : null}
        </div>

        {/* Skill pills */}
        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {skills.slice(0, 3).map((skill, idx) => (
              <span
                key={skill}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  idx === 0
                    ? "border border-[var(--accent-volt)] bg-[var(--accent-volt-soft)] text-[var(--text-ink)]"
                    : "border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
                }`}
              >
                {skill}
              </span>
            ))}
            {skills.length > 3 ? (
              <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-ash)]">
                +{skills.length - 3}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* 3-column stats bar */}
        <div
          className={`grid grid-cols-3 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-center ${
            compact ? "py-1.5" : "py-2.5"
          }`}
        >
          <div className="px-1">
            <p className={`font-display font-semibold text-[var(--text-ink)] ${compact ? "text-sm" : "text-base"}`}>
              {eventsCount}
            </p>
            <p className="text-[10px] text-[var(--text-ash)]">Events</p>
          </div>
          <div className="border-x border-[var(--border-hairline)] px-1">
            <p className={`font-display font-semibold text-[var(--text-ink)] ${compact ? "text-sm" : "text-base"}`}>
              {hoursCount}h
            </p>
            <p className="text-[10px] text-[var(--text-ash)]">Hours</p>
          </div>
          <div className="px-1">
            <p className={`font-display font-semibold text-[var(--text-ink)] ${compact ? "text-sm" : "text-base"}`}>
              {reliabilityLabel}
            </p>
            <p className="text-[10px] text-[var(--text-ash)]">Reliability</p>
          </div>
        </div>

        {/* Blurred / Revealed contact box */}
        <div
          className={`rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] ${
            compact ? "space-y-1.5 p-2.5" : "space-y-2 p-3"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-ink)]">Contact details</span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${statusPill.className}`}
            >
              {statusPill.label}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-ash)]">Phone</span>
              {contact.revealed && contact.phone ? (
                <a
                  href={`tel:${contact.phone}`}
                  className="font-mono font-medium text-[var(--text-ink)] hover:underline"
                >
                  {formatIndianPhoneDisplay(contact.phone)}
                </a>
              ) : contact.revealed ? (
                <span className="text-[11px] text-[var(--text-ash)]">Not added</span>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-mono font-medium text-[var(--text-ink)] blur-[5px]"
                >
                  +91 98765 43210
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-ash)]">Email</span>
              {contact.revealed && contact.email ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="truncate font-mono font-medium text-[var(--text-ink)] hover:underline"
                >
                  {contact.email}
                </a>
              ) : contact.revealed ? (
                <span className="text-[11px] text-[var(--text-ash)]">Not available</span>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-mono font-medium text-[var(--text-ink)] blur-[5px]"
                >
                  member@crewor.in
                </span>
              )}
            </div>
          </div>

          <p className="text-[11px] leading-snug text-[var(--text-ash)]">
            {statusPill.note}
          </p>
        </div>

        {/* Footer action slot */}
        {footer ? <div className="pt-0.5">{footer}</div> : null}
      </div>
    </article>
  );
}
