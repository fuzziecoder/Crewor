"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/primitives";

const SLIDES = [
  {
    title: "Find verified shifts",
    body: "Browse event roles across weddings, tech summits, concerts, and corporate expos — always ₹0 to apply.",
    accent: "bg-[#DCFCE7]",
    icon: (
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#1A1E1F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
        <path d="M8.5 11h5M11 8.5v5" />
      </svg>
    ),
  },
  {
    title: "Join your crew",
    body: "Accept an offer in one tap to unlock your private event chat, venue map, dress code, and team leader.",
    accent: "bg-[#E8F5E9]",
    icon: (
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#1A1E1F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="8" r="3" />
        <path d="M3 19a6 6 0 0 1 12 0" />
        <circle cx="17" cy="9" r="2.2" />
        <path d="M16 14a4.5 4.5 0 0 1 5 4.5" />
      </svg>
    ),
  },
  {
    title: "Get tracked pay",
    body: "Check in with your QR pass, log verified hours, see agreed pay clearly, and dispute any mismatch.",
    accent: "bg-[#FCE7F3]",
    icon: (
      <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#1A1E1F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="6" width="18" height="12" rx="3" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M7 12h.01M17 12h.01" />
      </svg>
    ),
  },
];

export default function IntroSlidesPage() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const current = SLIDES[index]!;

  function finish() {
    try {
      window.localStorage.setItem("crewor_intro_seen", "1");
    } catch {
      // ignore storage errors
    }
    router.replace("/login");
  }

  return (
    <main className="bg-crewor-app mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-5 pt-safe pb-safe">
      <div className="flex items-center justify-between pt-2">
        <Image src="/brand/crewor-wordmark-dark.svg" alt="crewor" width={128} height={26} priority />
        <button
          type="button"
          onClick={finish}
          className="text-xs font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
        >
          Skip
        </button>
      </div>

      <div className="app-enter flex flex-col items-center gap-6 py-8 text-center">
        <div
          className={`flex h-48 w-full max-w-[300px] items-center justify-center rounded-[28px] border border-[var(--border-hairline)] ${current.accent}`}
        >
          {current.icon}
        </div>
        <div className="space-y-2 px-2">
          <h1 className="font-display text-3xl font-medium tracking-tight text-[var(--text-ink)]">
            {current.title}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-ash)]">{current.body}</p>
        </div>

        <div className="flex items-center gap-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === index
                  ? "w-6 bg-[var(--surface-obsidian)]"
                  : "w-2 bg-[var(--border-hairline)]"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 pb-4">
        {index < SLIDES.length - 1 ? (
          <Button fullWidth onClick={() => setIndex((i) => i + 1)} className="py-3.5">
            Next
          </Button>
        ) : (
          <Button fullWidth onClick={finish} className="py-3.5">
            Get started
          </Button>
        )}
      </div>
    </main>
  );
}
