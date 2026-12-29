"use client";

import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";

export interface AuthStepItem {
  number: number;
  title: string;
  detail: string;
}

const DEFAULT_STEPS: AuthStepItem[] = [
  {
    number: 1,
    title: "Register your account",
    detail: "Verify your email or continue with Google in seconds.",
  },
  {
    number: 2,
    title: "Set up your crew profile",
    detail: "Confirm 18+ age, city, and preferred roles.",
  },
  {
    number: 3,
    title: "Accept shifts & check in",
    detail: "Join verified events with QR check-in and tracked pay.",
  },
];

export function AuthSplitShell({
  badgePrimary = "Join the Crew",
  badgeSecondary = "Free to apply",
  heading = "Start your Journey",
  subheading = "Follow these simple steps to set up your account.",
  steps = DEFAULT_STEPS,
  activeStepDefault = 1,
  children,
}: {
  badgePrimary?: string;
  badgeSecondary?: string;
  heading?: string;
  subheading?: string;
  steps?: readonly AuthStepItem[];
  activeStepDefault?: number;
  children: React.ReactNode;
}) {
  const [activeStep, setActiveStep] = useState<number>(activeStepDefault);

  return (
    <main className="bg-crewor-app flex min-h-dvh w-full items-center justify-center p-2.5 sm:p-4 lg:h-dvh lg:overflow-hidden lg:p-4">
      <div className="app-enter grid w-full max-w-[1060px] grid-cols-1 gap-3 rounded-[26px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] p-2.5 sm:rounded-[30px] sm:p-3 lg:h-full lg:max-h-[660px] lg:grid-cols-[1.02fr_1fr] lg:gap-4">
        {/* Left panel — Crewor Aurora theme */}
        <section
          aria-label="Account setup steps"
          className="bg-crewor-aurora relative flex flex-col justify-between overflow-hidden rounded-[20px] p-4 text-[var(--text-ink)] sm:rounded-[22px] sm:p-6 lg:p-7"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 50%, rgba(26,30,31,0.08) 100%)",
            }}
          />

          <div className="relative flex items-center justify-between gap-2">
            <Link href="/events" aria-label="Crewor home">
              <Image
                src="/brand/crewor-wordmark-dark.svg"
                alt="crewor"
                width={128}
                height={26}
                priority
              />
            </Link>
            <span className="rounded-full border border-white/60 bg-white/55 px-3 py-1 text-[11px] font-medium text-[var(--text-ink)] backdrop-blur-md lg:hidden">
              18+ · Free
            </span>
          </div>

          <div className="relative mt-6 space-y-4 lg:mt-0 lg:space-y-5">
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/65 bg-white/55 px-3 py-1 text-[11px] font-medium text-[var(--text-ink)] backdrop-blur-md">
                <span>{badgePrimary}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
                <span>{badgeSecondary}</span>
              </span>

              <h1 className="font-display text-2xl leading-[1.08] font-medium tracking-tight text-[var(--text-ink)] sm:text-3xl lg:text-[40px]">
                {heading}
              </h1>

              <p className="max-w-sm text-xs leading-relaxed text-[var(--text-ink)]/75 sm:text-sm">
                {subheading}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
              {steps.map((step) => {
                const active = activeStep === step.number;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveStep(step.number)}
                    aria-pressed={active}
                    className={`flex min-h-[60px] flex-row items-center gap-2.5 rounded-[16px] p-3 text-left transition sm:min-h-[112px] sm:flex-col sm:items-start sm:justify-between sm:rounded-[18px] sm:p-3.5 ${
                      active
                        ? "border border-white bg-[var(--surface-paper)] text-[var(--text-ink)]"
                        : "border border-white/50 bg-white/38 text-[var(--text-ink)]/80 backdrop-blur-md hover:bg-white/52"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                        active
                          ? "bg-[var(--surface-obsidian)] text-[var(--accent-volt)]"
                          : "bg-white/55 text-[var(--text-ink)]/75"
                      }`}
                    >
                      {step.number}
                    </span>
                    <span className="font-display text-xs leading-snug font-medium sm:text-[13px]">
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right panel — Auth form slot */}
        <section className="flex flex-col items-center justify-center px-2 py-3 sm:px-5 sm:py-3 lg:px-7 lg:py-2">
          <div className="w-full max-w-[404px]">{children}</div>
        </section>
      </div>
    </main>
  );
}
