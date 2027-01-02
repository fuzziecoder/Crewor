"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/primitives";

export interface QrTicketProps {
  eventTitle: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  roleTitle: string;
  status: "shortlisted" | "selected" | "confirmed";
  code: string;
  mapUrl?: string | null;
  coverGradient?: string;
}

export function QrTicketCard({
  eventTitle,
  dateLabel,
  timeLabel,
  venue,
  roleTitle,
  status,
  code,
  mapUrl,
  coverGradient = "linear-gradient(135deg, #1A1E1F 0%, #244032 55%, #A3EA75 100%)",
}: QrTicketProps) {
  const [showQr, setShowQr] = useState(false);

  // Deterministic pseudo-barcode bars from code
  const bars = Array.from({ length: 34 }, (_, i) => {
    const ch = code.charCodeAt(i % code.length) || 65;
    return {
      width: (ch + i) % 3 === 0 ? 4 : (ch + i) % 2 === 0 ? 2 : 1,
      gap: i % 4 === 0 ? 3 : 2,
    };
  });

  function handleDownload() {
    const text = `CREWOR CREW PASS\nEvent: ${eventTitle}\nRole: ${roleTitle}\nDate: ${dateLabel} · ${timeLabel}\nVenue: ${venue}\nStatus: ${status.toUpperCase()}\nPass Code: ${code}`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crewor-pass-${code}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto w-full max-w-sm rounded-[32px] bg-[var(--surface-obsidian)] p-3.5 text-white shadow-sm">
      {/* Top ticket header */}
      <div className="mb-3 flex items-center justify-between px-1">
        <span className="font-display text-xs font-medium tracking-wide text-white/80">
          Crew Pass
        </span>
        <Badge tone={status === "confirmed" ? "mint" : "lime"}>
          {status === "confirmed" ? "Confirmed" : status === "selected" ? "Selected" : "Shortlisted"}
        </Badge>
      </div>

      {/* Perforated white ticket body */}
      <div className="relative overflow-hidden rounded-[24px] bg-white text-[var(--text-ink)]">
        {/* Banner artwork */}
        <div
          className="flex h-36 flex-col justify-end p-4 text-white"
          style={{ background: coverGradient }}
        >
          <p className="text-[10px] font-medium uppercase tracking-widest text-white/80">
            Crewor Verified Shift
          </p>
          <h3 className="font-display text-lg font-medium leading-tight">{eventTitle}</h3>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-dashed border-[var(--border-hairline)] px-5 py-4 text-xs">
          <div>
            <p className="text-[11px] text-[var(--text-ash)]">Date</p>
            <p className="font-medium">{dateLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[var(--text-ash)]">Time</p>
            <p className="font-medium">{timeLabel}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-ash)]">Location</p>
            <p className="font-medium">{venue}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[var(--text-ash)]">Role</p>
            <p className="font-medium">{roleTitle}</p>
          </div>
        </div>

        {/* Side perforation notches */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[242px] -left-3 h-6 w-6 rounded-full bg-[var(--surface-obsidian)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[242px] -right-3 h-6 w-6 rounded-full bg-[var(--surface-obsidian)]"
        />

        {/* Pass code + Barcode / QR toggle */}
        <div className="flex flex-col items-center gap-2.5 px-5 py-4">
          <p className="font-mono text-xs tracking-wider text-[var(--text-ash)]">{code}</p>

          {showQr ? (
            <svg
              viewBox="0 0 120 120"
              width="148"
              height="148"
              role="img"
              aria-label={`QR code ${code}`}
            >
              <rect width="120" height="120" rx="12" fill="#FFFFFF" stroke="#E5E7EB" />
              <rect x="12" y="12" width="30" height="30" rx="4" fill="#1A1919" />
              <rect x="17" y="17" width="20" height="20" rx="2" fill="#FFFFFF" />
              <rect x="22" y="22" width="10" height="10" fill="#1A1919" />
              <rect x="78" y="12" width="30" height="30" rx="4" fill="#1A1919" />
              <rect x="83" y="17" width="20" height="20" rx="2" fill="#FFFFFF" />
              <rect x="88" y="22" width="10" height="10" fill="#1A1919" />
              <rect x="12" y="78" width="30" height="30" rx="4" fill="#1A1919" />
              <rect x="17" y="83" width="20" height="20" rx="2" fill="#FFFFFF" />
              <rect x="22" y="88" width="10" height="10" fill="#1A1919" />
              <rect x="52" y="14" width="8" height="8" fill="#1A1919" />
              <rect x="52" y="30" width="16" height="8" fill="#1A1919" />
              <rect x="52" y="52" width="16" height="16" rx="3" fill="#1A1919" />
              <rect x="76" y="52" width="10" height="22" fill="#1A1919" />
              <rect x="94" y="56" width="14" height="10" fill="#1A1919" />
              <rect x="56" y="78" width="12" height="12" fill="#1A1919" />
              <rect x="76" y="88" width="16" height="16" fill="#1A1919" />
              <rect x="98" y="82" width="10" height="22" fill="#1A1919" />
            </svg>
          ) : (
            <div className="flex h-16 w-full items-center justify-center gap-[2px] overflow-hidden" aria-label={`Barcode ${code}`}>
              {bars.map((b, i) => (
                <span
                  key={i}
                  className="inline-block h-14 bg-[#1A1919]"
                  style={{ width: `${b.width}px`, marginRight: `${b.gap}px` }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom ticket actions (download + Show QR pill) */}
      <div className="mt-3 flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleDownload}
          aria-label="Download pass"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          ↓
        </button>
        <button
          type="button"
          onClick={() => setShowQr((v) => !v)}
          className="flex h-11 flex-1 items-center gap-3 rounded-full bg-white/12 px-1.5 pr-4 text-xs font-medium text-white transition hover:bg-white/20"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-volt)] text-[11px] font-bold text-[var(--surface-obsidian)]">
            QR
          </span>
          <span className="flex-1 text-left">
            {showQr ? "Show Barcode" : "Show QR Code"}
          </span>
          <span className="opacity-70" aria-hidden="true">
            ›››
          </span>
        </button>
      </div>

      {mapUrl && (status === "selected" || status === "confirmed") ? (
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 py-2.5 text-xs font-medium text-white transition hover:bg-white/20"
        >
          <span aria-hidden="true">📍</span>
          <span>Open venue map →</span>
        </a>
      ) : null}
    </div>
  );
}
