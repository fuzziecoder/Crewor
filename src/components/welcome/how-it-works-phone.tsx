"use client";

import React from "react";

interface PhoneStepContent {
  stepIndex: number;
  greeting: string;
  subGreeting: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerPill: string;
  activeDayIdx: number;
  sectionHeading: string;
  leftCard: {
    pill: string;
    title: string;
    line1: string;
    line2: string;
    line3: string;
    bg: string;
    pillBg: string;
    leadRole: string;
    leadName: string;
    leadInitials: string;
  };
  rightCard: {
    pill: string;
    title: string;
    line1: string;
    line2: string;
    bg: string;
    pillBg: string;
    badge: string;
  };
  activeDockIdx: number;
  activeQuickIdx: number;
}

const WEEK_DAYS = [
  { day: "Sun", num: "22", dot: false },
  { day: "Mon", num: "23", dot: true },
  { day: "Tue", num: "24", dot: false },
  { day: "Wed", num: "25", dot: true },
  { day: "Thu", num: "26", dot: true },
  { day: "Fri", num: "27", dot: true },
  { day: "Sat", num: "28", dot: false },
] as const;

const PHONE_STEPS: PhoneStepContent[] = [
  {
    stepIndex: 0,
    greeting: "Hello, Aarav",
    subGreeting: "Today · Bengaluru",
    bannerTitle: "New shifts live",
    bannerSubtitle: "Verified roles · Free to apply",
    bannerPill: "+6",
    activeDayIdx: 3, // Wed
    sectionHeading: "Your matches",
    leftCard: {
      pill: "Verified",
      title: "Banquet Crew",
      line1: "25 Nov · ₹1,200",
      line2: "14:00–21:00",
      line3: "Hall A · 8 spots",
      bg: "#fef08a", // warm sunny yellow-pastel harmonizing with aurora lime
      pillBg: "rgba(255,255,255,0.62)",
      leadRole: "Organiser",
      leadName: "Kaveri Events",
      leadInitials: "KE",
    },
    rightCard: {
      pill: "Free",
      title: "Tech Summit",
      line1: "26 Nov",
      line2: "10:00–17:00",
      bg: "#dcfce7", // soft Crewor mint
      pillBg: "rgba(255,255,255,0.7)",
      badge: "₹1.5k",
    },
    activeDockIdx: 0,
    activeQuickIdx: 0,
  },
  {
    stepIndex: 1,
    greeting: "Offer ready!",
    subGreeting: "Step 02 · Confirm seat",
    bannerTitle: "You're selected",
    bannerSubtitle: "Review terms & accept offer",
    bannerPill: "✓",
    activeDayIdx: 4, // Thu
    sectionHeading: "Your plan",
    leftCard: {
      pill: "Locked seat",
      title: "Banquet Crew",
      line1: "26 Nov · Accepted",
      line2: "14:00–21:00",
      line3: "Gate A map live",
      bg: "#ecfdf5", // luminous mint
      pillBg: "rgba(220,252,231,0.95)",
      leadRole: "Team Lead",
      leadName: "Priya Menon",
      leadInitials: "PM",
    },
    rightCard: {
      pill: "Group",
      title: "Event Chat",
      line1: "12 confirmed",
      line2: "Briefing ready",
      bg: "#e0f2fe", // soft sky tint matching reference right card
      pillBg: "rgba(255,255,255,0.72)",
      badge: "Chat",
    },
    activeDockIdx: 1,
    activeQuickIdx: 1,
  },
  {
    stepIndex: 2,
    greeting: "Checked in ✓",
    subGreeting: "Step 03 · Shift tracked",
    bannerTitle: "Shift complete",
    bannerSubtitle: "QR scanned · Pay record locked",
    bannerPill: "₹",
    activeDayIdx: 6, // Sat
    sectionHeading: "Payout summary",
    leftCard: {
      pill: "Paid",
      title: "Banquet Crew",
      line1: "7h verified",
      line2: "QR scanned 13:58",
      line3: "₹1,200 tracked",
      bg: "#dcfce7", // Crewor verified mint
      pillBg: "rgba(255,255,255,0.75)",
      leadRole: "Verified by",
      leadName: "Crewor QR",
      leadInitials: "QR",
    },
    rightCard: {
      pill: "Passport",
      title: "Badge +1",
      line1: "12 shifts total",
      line2: "86h verified",
      bg: "#fce7f3", // soft Aurora blush
      pillBg: "rgba(255,255,255,0.75)",
      badge: "★ 4.9",
    },
    activeDockIdx: 2,
    activeQuickIdx: 2,
  },
];

export function HowItWorksPhone({
  activeStep,
  onSelectStep,
}: {
  activeStep: number;
  onSelectStep: (idx: number) => void;
}) {
  const safeIdx = Math.max(0, Math.min(2, activeStep));
  const data = PHONE_STEPS[safeIdx]!;

  return (
    <div className="relative flex flex-col items-center">
      {/* Soft ambient Aurora glow behind phone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-[64px]"
        style={{
          background:
            "radial-gradient(circle at 25% 25%, #ffbdf0, transparent 60%), radial-gradient(circle at 80% 75%, #3fe652, transparent 60%), radial-gradient(circle at 50% 50%, #e7ff2e, transparent 65%)",
        }}
      />

      {/* iPhone Hardware Frame */}
      <div className="relative w-[294px] rounded-[46px] border-[7px] border-[#1A1E1F] bg-[#FFFFFF] p-2 shadow-[0_28px_60px_-24px_rgba(26,30,31,0.38)] ring-1 ring-black/15 sm:w-[308px]">
        {/* Inner screen */}
        <div className="relative overflow-hidden rounded-[36px] bg-[#FAFBFB] px-3.5 pt-2.5 pb-3 text-[#111315]">
          {/* Status bar + Dynamic Island */}
          <div className="mb-3 flex items-center justify-between px-1 text-[10px] font-semibold">
            <span>9:41</span>
            <div className="h-[22px] w-[82px] rounded-full bg-[#111315]" />
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-[#111315]" />
              <span className="h-2 w-3.5 rounded-[3px] border border-[#111315]/70 bg-[#111315]/85" />
            </div>
          </div>

          {/* Greeting Header (matching reference) */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1A1E1F] text-[10px] font-semibold text-[#DCFCE7]">
              AS
            </div>
            <div className="min-w-0 flex-1 text-center">
              <p
                key={`g-${safeIdx}`}
                className="font-display truncate text-xs font-semibold transition-all duration-300"
              >
                {data.greeting}
              </p>
              <p className="text-[10px] text-[#6b7280]">{data.subGreeting}</p>
            </div>
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e6e8eb] bg-white text-[#111315]"
              aria-hidden="true"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </div>
          </div>

          {/* Animated Aurora Challenge Banner Card */}
          <div
            key={`banner-${safeIdx}`}
            className="bg-crewor-aurora relative mb-3 overflow-hidden rounded-[22px] p-3.5 transition-all duration-500"
            style={{ animation: "phoneStepEnter 380ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(145deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.08) 55%, rgba(26,30,31,0.06) 100%)",
              }}
            />
            <div className="relative flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <h4 className="font-display text-[17px] leading-[1.1] font-semibold tracking-tight text-[#111315]">
                  {data.bannerTitle}
                </h4>
                <p className="text-[10px] text-[#111315]/75">{data.bannerSubtitle}</p>

                {/* Overlapping avatar stack */}
                <div className="flex items-center pt-1.5 -space-x-1.5">
                  {["AN", "PM", "KR"].map((ini, idx) => (
                    <span
                      key={ini}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold ${
                        idx === 0
                          ? "bg-[#1A1E1F] text-[#DCFCE7]"
                          : idx === 1
                          ? "bg-[#ffbdf0] text-[#111315]"
                          : "bg-[#3fe652] text-[#111315]"
                      }`}
                    >
                      {ini}
                    </span>
                  ))}
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#1A1E1F] px-1 text-[9px] font-bold text-white">
                    {data.bannerPill}
                  </span>
                </div>
              </div>

              {/* Playful floating geometric cluster (nod to reference 3D rings) */}
              <svg
                viewBox="0 0 88 84"
                className="phone-float h-[74px] w-[78px] shrink-0"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="ringMint" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3fe652" />
                    <stop offset="100%" stopColor="#16a34a" />
                  </linearGradient>
                  <linearGradient id="ringPink" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ff9ce6" />
                    <stop offset="100%" stopColor="#e879f9" />
                  </linearGradient>
                  <linearGradient id="ringLime" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e7ff2e" />
                    <stop offset="100%" stopColor="#a3e635" />
                  </linearGradient>
                </defs>
                <circle
                  cx="54"
                  cy="24"
                  r="14"
                  fill="none"
                  stroke="url(#ringMint)"
                  strokeWidth="9"
                  style={{
                    transformOrigin: "54px 24px",
                    transform: `rotate(${safeIdx * 35}deg)`,
                    transition: "transform 600ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                />
                <circle cx="30" cy="40" r="13" fill="#1A1E1F" />
                <circle cx="30" cy="40" r="5" fill="#fafbfb" />
                <circle
                  cx="56"
                  cy="54"
                  r="13"
                  fill="none"
                  stroke="url(#ringPink)"
                  strokeWidth="8"
                />
                <circle cx="28" cy="64" r="9" fill="url(#ringLime)" />
              </svg>
            </div>
          </div>

          {/* 7-Day Interactive Week Strip (matching reference) */}
          <div className="mb-3 grid grid-cols-7 gap-1 text-center">
            {WEEK_DAYS.map((d, idx) => {
              const active = idx === data.activeDayIdx;
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => onSelectStep(idx <= 3 ? 0 : idx <= 5 ? 1 : 2)}
                  className={`flex flex-col items-center justify-center rounded-[13px] py-1.5 transition-all duration-300 ${
                    active
                      ? "bg-[#1A1E1F] text-white shadow-sm"
                      : "border border-[#e6e8eb]/80 bg-white text-[#6b7280] hover:border-[#1A1E1F]/40"
                  }`}
                >
                  <span
                    className={`mb-0.5 h-1 w-1 rounded-full ${
                      active
                        ? "bg-[#e7ff2e]"
                        : d.dot
                        ? "bg-[#22c55e]"
                        : "bg-transparent"
                    }`}
                  />
                  <span className="text-[8px] font-medium opacity-80">{d.day}</span>
                  <span className={`text-[10px] font-semibold ${active ? "text-white" : "text-[#111315]"}`}>
                    {d.num}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Section Title */}
          <p className="font-display mb-2 px-0.5 text-sm font-semibold text-[#111315]">
            {data.sectionHeading}
          </p>

          {/* 2-Column Bento Cards (matching reference yellow + blue + pink pills) */}
          <div
            key={`bento-${safeIdx}`}
            className="mb-3 grid grid-cols-2 gap-2"
            style={{ animation: "phoneStepEnter 420ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          >
            {/* Tall Left Card */}
            <div
              className="flex min-h-[150px] flex-col justify-between rounded-[20px] p-3 text-[#111315] transition-colors duration-500"
              style={{ backgroundColor: data.leftCard.bg }}
            >
              <div className="space-y-1.5">
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: data.leftCard.pillBg }}
                >
                  {data.leftCard.pill}
                </span>
                <p className="font-display text-sm leading-tight font-semibold">
                  {data.leftCard.title}
                </p>
                <div className="space-y-0.5 text-[9.5px] leading-snug text-[#111315]/75">
                  <p>{data.leftCard.line1}</p>
                  <p>{data.leftCard.line2}</p>
                  <p>{data.leftCard.line3}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1A1E1F] text-[8px] font-bold text-[#DCFCE7]">
                  {data.leftCard.leadInitials}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-[8px] text-[#111315]/60">{data.leftCard.leadRole}</p>
                  <p className="truncate text-[9.5px] font-semibold">{data.leftCard.leadName}</p>
                </div>
              </div>
            </div>

            {/* Right Stack: Blue/Mint Card + Pink Icon Pill Card */}
            <div className="flex flex-col gap-2">
              <div
                className="flex flex-1 flex-col justify-between rounded-[20px] p-3 text-[#111315] transition-colors duration-500"
                style={{ backgroundColor: data.rightCard.bg }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="rounded-full px-2 py-0.5 text-[9px] font-semibold"
                    style={{ backgroundColor: data.rightCard.pillBg }}
                  >
                    {data.rightCard.pill}
                  </span>
                  <span className="text-[9px] font-bold text-[#111315]/75">
                    {data.rightCard.badge}
                  </span>
                </div>
                <div className="mt-2 space-y-0.5">
                  <p className="font-display text-sm leading-tight font-semibold">
                    {data.rightCard.title}
                  </p>
                  <p className="text-[9.5px] text-[#111315]/70">{data.rightCard.line1}</p>
                  <p className="text-[9.5px] text-[#111315]/70">{data.rightCard.line2}</p>
                </div>
              </div>

              {/* Pink Quick Action Pill Row (exact nod to reference bottom-right pink card) */}
              <div className="flex items-center justify-around rounded-[18px] bg-[#ffbdf0] px-2 py-2.5">
                {["📍", "💬", "QR"].map((icon, idx) => {
                  const active = idx === data.activeQuickIdx;
                  return (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => onSelectStep(idx)}
                      aria-label={`Preview step ${idx + 1}`}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[9px] font-bold transition-all ${
                        active
                          ? "scale-110 bg-[#1A1E1F] text-[#DCFCE7] shadow-sm"
                          : "bg-white/90 text-[#111315]"
                      }`}
                    >
                      {icon}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Floating Dark Obsidian Bottom Dock (matching reference) */}
          <div className="flex items-center justify-between rounded-full bg-[#1A1E1F] px-2.5 py-2 text-white">
            {[
              { label: "Discover", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
              { label: "Apply", icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" },
              { label: "QR & Pay", icon: "M4 19V5M9 19v-7M14 19v-4M19 19V9" },
              { label: "Profile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0" },
            ].map((item, idx) => {
              const active = idx === data.activeDockIdx;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSelectStep(Math.min(2, idx))}
                  aria-label={item.label}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ${
                    active ? "bg-white text-[#111315] shadow-sm" : "text-white/70 hover:text-white"
                  }`}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={item.icon} />
                  </svg>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle CSS animations (respects reduced motion) */}
      <style jsx>{`
        @keyframes phoneStepEnter {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes phoneFloat {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-5px);
          }
        }
        .phone-float {
          animation: phoneFloat 4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .phone-float {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
