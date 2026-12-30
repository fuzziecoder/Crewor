"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, useGSAP);

const HOW_STEPS = [
  {
    num: "01",
    title: "Find your shift",
    body: "Filter verified event roles by city, category, date, and pay type. Every detail is upfront.",
    screenLabel: "Discover",
    screenLine: "Banquet Crew · ₹1,200 · 8 spots left",
  },
  {
    num: "02",
    title: "Apply & confirm",
    body: "Apply free in one tap. A seat is reserved only after you review the offer and accept.",
    screenLabel: "Offer ready",
    screenLine: "Accept to unlock private event group",
  },
  {
    num: "03",
    title: "Check in & track pay",
    body: "Scan your QR pass on event day, report issues if needed, and track agreed payout status.",
    screenLabel: "Verified shift",
    screenLine: "QR checked in · Payment tracked",
  },
];

const FEATURES = [
  {
    num: "01",
    title: "WhatsApp import",
    body: "Paste an existing WhatsApp requirement. Crewor extracts fields, flags missing ones, and never auto-publishes.",
  },
  {
    num: "02",
    title: "Private event groups",
    body: "Only confirmed workers, team leaders, and agency staff can open shift briefings and announcements.",
  },
  {
    num: "03",
    title: "QR attendance",
    body: "Unique event-day passes block duplicate scans and write manual corrections to an audit log.",
  },
  {
    num: "04",
    title: "Venue map links",
    body: "Share exact Google Maps reporting gates right inside the shift card and event group.",
  },
  {
    num: "05",
    title: "Issue reports",
    body: "Every photo issue report tracks an owner, status, and full history until resolved.",
  },
];

const STACKED_REASONS = [
  {
    num: "01",
    title: "Free to apply. Always.",
    body: "Workers never pay registration or application fees to access verified shifts.",
    cls: "bg-[#1A1E1F] text-white",
  },
  {
    num: "02",
    title: "Phone privacy built in.",
    body: "Phone numbers stay hidden until a worker is selected and explicitly consents.",
    cls: "bg-[#DCFCE7] text-[#1A1E1F]",
  },
  {
    num: "03",
    title: "No double bookings.",
    body: "Atomic database transactions lock seats so roles can never be overbooked.",
    cls: "bg-[#EEF0F2] text-[#1A1E1F]",
  },
  {
    num: "04",
    title: "18+ & zero Aadhaar.",
    body: "Age-gated onboarding with zero Aadhaar collection or document copies stored.",
    cls: "border border-[#1A1E1F]/12 bg-white text-[#1A1E1F]",
  },
];

export function WelcomeSections4To9() {
  const scopeRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [featureIndex, setFeatureIndex] = useState(0);

  useGSAP(
    () => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      // Section 4: Inline photo pills pop in between statement words
      gsap.from(".statement-pill", {
        scale: 0.65,
        opacity: 0,
        duration: 0.7,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".statement-section",
          start: "top 75%",
          once: true,
        },
      });

      // Section 5: Two paths slide from opposite sides
      gsap.from(".path-left", {
        x: -48,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: ".paths-section", start: "top 78%", once: true },
      });
      gsap.from(".path-right", {
        x: 48,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: { trigger: ".paths-section", start: "top 78%", once: true },
      });

      // Section 6: Desktop pinned 3-step crossfade
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        ScrollTrigger.create({
          trigger: ".how-pin-section",
          start: "top top",
          end: "+=1400",
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const idx = Math.min(2, Math.floor(self.progress * 3));
            setActiveStep(idx);
          },
        });
      });

      // Section 7: Crew route MotionPath dot traveling along curved SVG path
      gsap.to(".crew-route-dot", {
        motionPath: {
          path: ".crew-route-path",
          align: ".crew-route-path",
          alignOrigin: [0.5, 0.5],
        },
        ease: "none",
        scrollTrigger: {
          trigger: ".crew-route-section",
          start: "top 75%",
          end: "bottom 55%",
          scrub: true,
        },
      });

      return () => mm.revert();
    },
    { scope: scopeRef }
  );

  return (
    <div ref={scopeRef} className="space-y-0">
      {/* SECTION 4: BIG STATEMENT (Full-width Obsidian contrast band with crisp inline icon pills) */}
      <section className="statement-section relative w-full overflow-hidden bg-[var(--surface-obsidian)] px-4 py-20 text-white lg:px-8 lg:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-16 h-64 w-64 rounded-full bg-[var(--aurora-pink)]/22 blur-[90px]" />
          <div className="absolute -right-16 -bottom-24 h-72 w-72 rounded-full bg-[var(--aurora-mint)]/22 blur-[90px]" />
        </div>
        <div className="relative mx-auto max-w-5xl text-center">
          <p className="mb-5 font-mono text-[11px] tracking-[0.2em] text-[var(--accent-volt)] uppercase">
            02 / Simple Flow
          </p>
          <h2 className="font-display text-3xl leading-[1.2] font-medium tracking-[-0.025em] sm:text-5xl lg:text-6xl">
            Turn your{" "}
            <span className="statement-pill mx-1.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--accent-volt)] px-3.5 align-middle font-mono text-xs font-semibold tracking-wider text-[var(--text-ink)] uppercase sm:h-12 sm:px-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M3 10h18M8 3v4M16 3v4" />
              </svg>
              Events
            </span>{" "}
            spare shifts into{" "}
            <span className="text-[var(--accent-volt)]">tracked pay</span> — in{" "}
            <span className="statement-pill mx-1.5 inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 align-middle font-mono text-xs font-semibold tracking-wider text-white uppercase backdrop-blur-md sm:h-12 sm:px-4">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent-volt)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              3 steps
            </span>{" "}
            three simple steps
          </h2>
        </div>
      </section>

      {/* SECTION 5: TWO PATHS (White primary surface, cards slide from opposite sides) */}
      <section className="paths-section bg-white px-4 py-16 text-[#1A1E1F] lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl space-y-10">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#1A1E1F]/55 uppercase">
              03 / Two Paths
            </p>
            <h2 className="font-display text-3xl font-medium tracking-[-0.025em] sm:text-5xl">
              The platform where crews meet verified work
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="path-left flex flex-col justify-between rounded-[28px] bg-[#EEF0F2] p-7 lg:min-h-[320px]">
              <span className="w-fit rounded-full bg-white px-3 py-1 font-mono text-[10px] tracking-widest uppercase">
                For Volunteers
              </span>
              <div className="mt-10 space-y-3">
                <h3 className="font-display text-3xl font-medium">Find shifts free</h3>
                <p className="max-w-sm text-sm text-[#1A1E1F]/70">
                  Browse verified roles, accept offers before a seat locks, join private event groups, and track payout status.
                </p>
                <Link
                  href="/signup"
                  className="inline-flex rounded-full bg-[#1A1E1F] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
                >
                  Start finding work →
                </Link>
              </div>
            </div>

            <div className="path-right flex flex-col justify-between rounded-[28px] bg-[#1A1E1F] p-7 text-white lg:min-h-[320px]">
              <span className="w-fit rounded-full bg-[#DCFCE7] px-3 py-1 font-mono text-[10px] font-semibold tracking-widest text-[#1A1E1F] uppercase">
                For Agencies
              </span>
              <div className="mt-10 space-y-3">
                <h3 className="font-display text-3xl font-medium">Coordinate crews fast</h3>
                <p className="max-w-sm text-sm text-white/75">
                  Paste WhatsApp requirements, review missing fields, publish once verified, scan QR check-ins, and track payments.
                </p>
                <Link
                  href="/signup"
                  className="inline-flex rounded-full bg-[#DCFCE7] px-5 py-2.5 text-xs font-semibold text-[#1A1E1F] transition hover:brightness-95"
                >
                  Hire a crew →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: HOW IT WORKS (Desktop pinned 3-step phone mockup; Mobile swipe cards) */}
      <section className="how-pin-section bg-[#F5F6F7] px-4 py-16 text-[#1A1E1F] lg:px-8 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#1A1E1F]/55 uppercase">
                04 / How It Works
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
                Three steps from post to paid
              </h2>
            </div>
            <p className="hidden font-mono text-sm font-semibold lg:block">
              {HOW_STEPS[activeStep]?.num} / 03
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Step list */}
            <div className="space-y-3 lg:col-span-6">
              {HOW_STEPS.map((step, i) => {
                const isActive = activeStep === i;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(i)}
                    className={`w-full rounded-[22px] border p-5 text-left transition ${
                      isActive
                        ? "border-[#1A1E1F] bg-white"
                        : "border-[#1A1E1F]/10 bg-white/60 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold">{step.num}</span>
                      {isActive ? (
                        <span className="h-2 w-2 rounded-full bg-[#DCFCE7]" />
                      ) : null}
                    </div>
                    <h3 className="font-display mt-2 text-xl font-medium">{step.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#1A1E1F]/70">{step.body}</p>
                    <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#EEF0F2]">
                      <div
                        className={`h-full rounded-full bg-[#1A1E1F] transition-all duration-300 ${
                          isActive ? "w-full" : i < activeStep ? "w-full opacity-40" : "w-0"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Phone mockup */}
            <div className="flex justify-center lg:col-span-6">
              <div className="w-[270px] rounded-[40px] border-[6px] border-[#1A1E1F] bg-white p-4">
                <div className="mx-auto mb-5 h-5 w-24 rounded-full bg-[#1A1E1F]" />
                <div className="flex h-[320px] flex-col justify-between rounded-[24px] bg-[#1A1E1F] p-5 text-white">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#DCFCE7]">{HOW_STEPS[activeStep]?.screenLabel}</span>
                    <span>{HOW_STEPS[activeStep]?.num}/03</span>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-display text-2xl font-medium leading-tight">
                      {HOW_STEPS[activeStep]?.title}
                    </h4>
                    <p className="text-xs text-white/75">{HOW_STEPS[activeStep]?.screenLine}</p>
                  </div>
                  <div className="rounded-full bg-[#DCFCE7] py-2.5 text-center text-xs font-semibold text-[#1A1E1F]">
                    Crewor App
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: CREW ROUTE (MotionPath SVG dot from Apply -> Paid) */}
      <section className="crew-route-section bg-white px-4 py-14 text-[#1A1E1F] lg:px-8">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#1A1E1F]/55 uppercase">
              05 / Crew Route
            </p>
            <span className="font-mono text-[11px] text-[#1A1E1F]/60">Apply → Paid</span>
          </div>
          <div className="relative">
            <svg viewBox="0 0 900 120" className="w-full overflow-visible" fill="none">
              <path
                className="crew-route-path"
                d="M 20 80 C 210 10, 360 110, 560 40 C 700 -5, 810 85, 880 55"
                stroke="#1A1E1F"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.28"
              />
              <circle className="crew-route-dot" cx="20" cy="80" r="10" fill="#DCFCE7" stroke="#1A1E1F" strokeWidth="2.5" />
            </svg>
            <div className="mt-2 flex justify-between font-mono text-[11px] font-medium text-[#1A1E1F]/75">
              <span>Apply</span>
              <span>Confirmed</span>
              <span>Checked in</span>
              <span>Paid</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: FEATURES SLIDER (Swiper with arrows, drag & 01/05 counter) */}
      <section className="bg-white px-4 py-16 text-[#1A1E1F] lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#1A1E1F]/55 uppercase">
                06 / Features
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium sm:text-4xl">
                Built for real event days
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold">
                {String(featureIndex + 1).padStart(2, "0")} / 05
              </span>
              <button
                type="button"
                className="feat-prev flex h-9 w-9 items-center justify-center rounded-full border border-[#1A1E1F]/20 text-sm hover:bg-[#1A1E1F] hover:text-white"
                aria-label="Previous feature"
              >
                ←
              </button>
              <button
                type="button"
                className="feat-next flex h-9 w-9 items-center justify-center rounded-full border border-[#1A1E1F]/20 text-sm hover:bg-[#1A1E1F] hover:text-white"
                aria-label="Next feature"
              >
                →
              </button>
            </div>
          </div>

          <Swiper
            modules={[Navigation]}
            spaceBetween={16}
            slidesPerView={1.15}
            breakpoints={{
              768: { slidesPerView: 2.2 },
              1024: { slidesPerView: 3.1 },
            }}
            navigation={{ prevEl: ".feat-prev", nextEl: ".feat-next" }}
            onSlideChange={(swiper) => setFeatureIndex(swiper.realIndex)}
          >
            {FEATURES.map((feat) => (
              <SwiperSlide key={feat.num}>
                <div className="flex h-52 flex-col justify-between rounded-[24px] border border-[#1A1E1F]/10 bg-[#EEF0F2] p-6">
                  <span className="font-mono text-xs font-semibold text-[#1A1E1F]/55">
                    {feat.num}
                  </span>
                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-medium">{feat.title}</h3>
                    <p className="text-xs leading-relaxed text-[#1A1E1F]/75">{feat.body}</p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </section>

      {/* SECTION 9: WHY CREWOR (Sticky overlapping stacked cards) */}
      <section className="bg-white px-4 py-16 text-[#1A1E1F] lg:px-8 lg:py-24">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="space-y-2 text-center">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#1A1E1F]/55 uppercase">
              07 / Why Crewor
            </p>
            <h2 className="font-display text-3xl font-medium sm:text-5xl">
              Built around fairness &amp; clarity
            </h2>
          </div>

          <div className="relative space-y-5 pb-8">
            {STACKED_REASONS.map((card, i) => (
              <div
                key={card.num}
                style={{ top: `${88 + i * 16}px` }}
                className={`sticky flex min-h-[180px] flex-col justify-between rounded-[28px] p-7 ${card.cls}`}
              >
                <span className="font-mono text-xs opacity-60">{card.num}</span>
                <div className="space-y-1.5">
                  <h3 className="font-display text-2xl font-medium sm:text-3xl">{card.title}</h3>
                  <p className="max-w-lg text-sm opacity-80">{card.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
