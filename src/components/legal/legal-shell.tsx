import Image from "next/image";
import Link from "next/link";
import React from "react";
import { LEGAL_CONFIG } from "@/lib/legal/config";

const LEGAL_NAV = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund", label: "Refund & Cancellation" },
  { href: "/delete-account", label: "Delete Account" },
] as const;

export function LegalShell({
  activePath,
  title,
  subtitle,
  children,
}: {
  activePath: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-crewor-app min-h-dvh text-[var(--text-ink)]">
      {/* Clean top bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--surface-paper)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/welcome" aria-label="Crewor home">
            <Image
              src="/brand/crewor-wordmark-dark.svg"
              alt="Crewor"
              width={118}
              height={24}
              priority
            />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/signin"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]"
            >
              Sign in
            </Link>
            <Link
              href="/events"
              className="rounded-full bg-[var(--surface-obsidian)] px-3.5 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
            >
              Open app
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Subtle Aurora Header Banner */}
        <section className="relative overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="bg-crewor-aurora pointer-events-none absolute inset-x-0 top-0 h-2.5 opacity-90"
          />
          <div className="space-y-2 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-volt-soft)] px-3 py-1 text-[11px] font-medium text-[#14532d]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
              Legal · Effective {LEGAL_CONFIG.effectiveDate}
            </span>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-sm text-[var(--text-ash)]">{subtitle}</p>
            <p className="text-xs text-[var(--text-ash)]">
              Last updated: {LEGAL_CONFIG.lastUpdated} · Operator:{" "}
              {LEGAL_CONFIG.operatorLegalName}
            </p>
          </div>

          {/* Cross-link nav pills */}
          <nav
            aria-label="Legal documents"
            className="mt-5 flex gap-2 overflow-x-auto pb-1"
          >
            {LEGAL_NAV.map((item) => {
              const active = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-white"
                      : "border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)] hover:border-[var(--surface-obsidian)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </section>

        {/* Document Body */}
        <article className="space-y-7 rounded-[26px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-6 text-sm leading-relaxed text-[var(--text-ink)]/90 sm:p-9">
          {children}
        </article>

        {/* Contact Footer */}
        <footer className="flex flex-col items-start justify-between gap-3 rounded-[22px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-6 py-4 text-xs text-[var(--text-ash)] sm:flex-row sm:items-center">
          <span>
            © {new Date().getFullYear()} {LEGAL_CONFIG.brandName}. Built for India&apos;s event crews.
          </span>
          <div className="flex flex-wrap gap-3">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="underline underline-offset-4 hover:text-[var(--text-ink)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </footer>
      </main>
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-b border-[var(--border-hairline)] pb-6 last:border-b-0 last:pb-0">
      <h2 className="font-display text-lg font-semibold text-[var(--text-ink)] sm:text-xl">
        {title}
      </h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

export function LegalContactBlock() {
  return (
    <div className="rounded-[18px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-4 text-xs leading-relaxed">
      <p>
        <strong>Platform:</strong> {LEGAL_CONFIG.brandName}
      </p>
      <p>
        <strong>Operator:</strong> {LEGAL_CONFIG.operatorLegalName}, individual operating under the
        brand {LEGAL_CONFIG.brandName}
      </p>
      <p>
        <strong>Address:</strong> {LEGAL_CONFIG.postalAddress}
      </p>
      <p>
        <strong>Support email:</strong> {LEGAL_CONFIG.supportEmail}
      </p>
      <p>
        <strong>Privacy email:</strong> {LEGAL_CONFIG.privacyEmail}
      </p>
      <p>
        <strong>Grievance officer / contact:</strong> {LEGAL_CONFIG.grievanceOfficerName}
      </p>
      <p>
        <strong>Grievance email:</strong> {LEGAL_CONFIG.grievanceEmail}
      </p>
      <p>
        <strong>Website:</strong> {LEGAL_CONFIG.websiteUrl}
      </p>
      <p className="mt-2 text-[var(--text-ash)]">
        Grievance timeline (IT Rules 2021): acknowledged within {LEGAL_CONFIG.grievanceAckTimeline}{" "}
        and resolved within {LEGAL_CONFIG.grievanceResolveTimeline}.
      </p>
    </div>
  );
}
