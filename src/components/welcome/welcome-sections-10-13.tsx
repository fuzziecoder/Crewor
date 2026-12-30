"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BLOG_POSTS } from "@/lib/blog/posts";

const MARQUEE_CATEGORIES = [
  "Weddings",
  "Tech Summits",
  "Concerts",
  "Catering",
  "Corporate Expos",
  "Promotions",
  "Sports",
  "Registration Desks",
];

const FAQ_DATA = {
  workers: [
    {
      q: "Is Crewor free for workers?",
      a: "Yes. Workers never pay to sign up, apply, or accept a shift.",
    },
    {
      q: "When is my phone number shared?",
      a: "Only after an agency selects you, you accept the offer, and you consent to sharing.",
    },
    {
      q: "Do I need to upload Aadhaar?",
      a: "No. Crewor never requests or stores Aadhaar numbers or document copies.",
    },
    {
      q: "What if the payment differs from what was agreed?",
      a: "Every shift locks the agreed pay snapshot. You can raise a dispute directly inside Payments.",
    },
  ],
  agencies: [
    {
      q: "How do agencies get verified?",
      a: "Submit your organisation details in onboarding. Platform admins review manually before publishing is unlocked.",
    },
    {
      q: "Does WhatsApp import auto-publish posts?",
      a: "Never. Extracted fields and missing-field flags always wait for your explicit approval.",
    },
    {
      q: "Can roles get overbooked when multiple people accept?",
      a: "No. Offer acceptance runs inside a Postgres transaction that locks seats atomically.",
    },
    {
      q: "How does event-day attendance work?",
      a: "Team leaders scan worker QR passes. Duplicate scans are blocked and corrections are logged.",
    },
  ],
};

export function WelcomeSections10To13() {
  const [paused, setPaused] = useState(false);
  const [dayRate, setDayRate] = useState(1200);
  const [shifts, setShifts] = useState(8);
  const [displayTotal, setDisplayTotal] = useState(1200 * 8);
  const [faqTab, setFaqTab] = useState<"workers" | "agencies">("workers");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const targetTotal = dayRate * shifts;

  // Smooth count-to animation for earnings estimate
  useEffect(() => {
    const start = displayTotal;
    const diff = targetTotal - start;
    if (diff === 0) return;
    const steps = 12;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      setDisplayTotal(Math.round(start + (diff * frame) / steps));
      if (frame >= steps) window.clearInterval(id);
    }, 18);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetTotal]);

  return (
    <div className="space-y-0">
      {/* SECTION 10: CATEGORIES AUTO MARQUEE */}
      <section className="overflow-hidden border-y border-[#0A0A0A]/10 bg-[#F5F6F7] py-10 text-[#0A0A0A]">
        <div className="mx-auto mb-4 flex max-w-6xl items-center justify-between px-4 lg:px-8">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
            08 / Categories
          </p>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-full border border-[#0A0A0A]/20 bg-white px-3 py-1 font-mono text-[11px]"
          >
            {paused ? "Play" : "Pause"}
          </button>
        </div>
        <div
          className="flex w-max gap-3 px-4"
          style={{
            animation: "creworMarquee 26s linear infinite",
            animationPlayState: paused ? "paused" : "running",
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {[...MARQUEE_CATEGORIES, ...MARQUEE_CATEGORIES].map((cat, idx) => (
            <span
              key={`${cat}-${idx}`}
              className="rounded-full border border-[#0A0A0A]/12 bg-white px-6 py-3 font-display text-lg font-medium whitespace-nowrap"
            >
              {cat}
            </span>
          ))}
        </div>
        <style jsx>{`
          @keyframes creworMarquee {
            from {
              transform: translateX(0);
            }
            to {
              transform: translateX(-50%);
            }
          }
        `}</style>
      </section>

      {/* SECTION 11: EARNINGS ESTIMATOR */}
      <section className="bg-white px-4 py-16 text-[#0A0A0A] lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-8 rounded-[32px] bg-[#EDEDED] p-6 sm:p-10 md:grid-cols-2">
          <div className="space-y-5">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
              09 / Earnings Estimator
            </p>
            <h2 className="font-display text-3xl font-medium">Estimate monthly shift pay</h2>

            <label className="block space-y-2 text-xs font-medium">
              <div className="flex justify-between">
                <span>Day rate</span>
                <span className="font-mono">₹{dayRate.toLocaleString("en-IN")}</span>
              </div>
              <input
                type="range"
                min={600}
                max={3000}
                step={100}
                value={dayRate}
                onChange={(e) => setDayRate(Number(e.target.value))}
                className="w-full accent-[#0A0A0A]"
              />
            </label>

            <label className="block space-y-2 text-xs font-medium">
              <div className="flex justify-between">
                <span>Shifts per month</span>
                <span className="font-mono">{shifts}</span>
              </div>
              <input
                type="range"
                min={1}
                max={24}
                step={1}
                value={shifts}
                onChange={(e) => setShifts(Number(e.target.value))}
                className="w-full accent-[#0A0A0A]"
              />
            </label>
          </div>

          <div className="flex flex-col justify-between rounded-[24px] bg-[#0A0A0A] p-7 text-white">
            <p className="font-mono text-[11px] tracking-widest text-[#A3EA75] uppercase">
              Estimated total / month
            </p>
            <p className="font-display my-4 text-5xl font-medium tracking-tight">
              ₹{displayTotal.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] leading-relaxed text-white/65">
              Estimate only (day rate × shifts per month). Not a guarantee of bookings or income.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 12: FAQ ACCORDION (Workers / Agencies tabs, inspired by reference #5) */}
      <section className="bg-white px-4 py-16 text-[#0A0A0A] lg:px-8 lg:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
              10 / FAQ
            </p>
            <h2 className="font-display text-4xl leading-tight font-medium">
              What would you like to know?
            </h2>
            <p className="text-sm text-[#0A0A0A]/65">
              Key details for event workers and agencies using Crewor.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex rounded-full bg-[#EDEDED] p-1">
              <button
                type="button"
                onClick={() => {
                  setFaqTab("workers");
                  setOpenFaq(0);
                }}
                className={`rounded-full px-5 py-2 text-xs font-medium transition ${
                  faqTab === "workers" ? "bg-[#0A0A0A] text-white" : "text-[#0A0A0A]/75"
                }`}
              >
                Workers
              </button>
              <button
                type="button"
                onClick={() => {
                  setFaqTab("agencies");
                  setOpenFaq(0);
                }}
                className={`rounded-full px-5 py-2 text-xs font-medium transition ${
                  faqTab === "agencies" ? "bg-[#0A0A0A] text-white" : "text-[#0A0A0A]/75"
                }`}
              >
                Agencies
              </button>
            </div>

            <div className="space-y-2.5">
              {FAQ_DATA[faqTab].map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-[20px] border border-[#0A0A0A]/8 bg-[#F5F6F7] px-5 py-4"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium"
                    >
                      <span>{item.q}</span>
                      <span
                        className={`text-lg transition-transform duration-200 ${
                          open ? "rotate-45" : "rotate-0"
                        }`}
                      >
                        +
                      </span>
                    </button>
                    {open ? (
                      <p className="mt-2 text-xs leading-relaxed text-[#0A0A0A]/70">{item.a}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 13A: BLOG PREVIEW */}
      <section className="bg-white px-4 py-14 text-[#0A0A0A] lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
                11 / Guides &amp; Updates
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium">From the Crewor blog</h2>
            </div>
            <Link href="/blog" className="text-xs font-medium underline underline-offset-4">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {BLOG_POSTS.slice(0, 3).map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="flex flex-col justify-between rounded-[24px] border border-[#0A0A0A]/10 bg-[#F5F6F7] p-6 transition hover:border-[#0A0A0A]"
              >
                <div className="space-y-2">
                  <p className="font-mono text-[10px] tracking-widest text-[#0A0A0A]/55 uppercase">
                    {post.date} · {post.tag}
                  </p>
                  <h3 className="font-display text-lg font-medium leading-snug">{post.title}</h3>
                  <p className="text-xs leading-relaxed text-[#0A0A0A]/70">{post.excerpt}</p>
                </div>
                <span className="mt-5 text-xs font-semibold">Read guide →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 13B: DARK GRADIENT CTA PANEL */}
      <section className="bg-white px-4 pt-6 pb-8 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 rounded-[36px] bg-[radial-gradient(circle_at_50%_0%,#3B4635_0%,#0A0A0A_58%)] px-6 py-20 text-center text-white">
          <p className="font-mono text-[11px] tracking-[0.2em] text-[#A3EA75] uppercase">
            12 / Get Started
          </p>
          <h2 className="font-display max-w-xl text-4xl font-medium tracking-tight sm:text-5xl">
            Ready to find your crew?
          </h2>
          <p className="max-w-md text-sm text-white/70">
            Free for workers. Verified agencies only. Built for mobile-first event staffing across India.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-full bg-[#A3EA75] px-7 py-3.5 text-sm font-semibold text-[#0A0A0A] transition hover:brightness-95"
            >
              Find work
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/25 px-7 py-3.5 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Hire crew
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 13C: ROUNDED WHITE FOOTER WITH LARGE FADED WORDMARK */}
      <footer className="bg-[#EDEDED] px-4 pt-10 pb-8 text-[#0A0A0A] lg:px-8">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-[32px] border border-[#0A0A0A]/8 bg-white px-6 pt-10 pb-4 sm:px-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="space-y-3 md:col-span-5">
              <Image src="/brand/crewor-wordmark-dark.svg" alt="Crewor" width={136} height={28} />
              <p className="max-w-xs text-xs leading-relaxed text-[#0A0A0A]/65">
                Mobile-first event staffing platform replacing messy WhatsApp groups with clear shifts, attendance, and pay tracking.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6 text-xs md:col-span-7">
              <div className="space-y-2">
                <p className="font-semibold">Product</p>
                <div className="flex flex-col gap-1.5 text-[#0A0A0A]/70">
                  <Link href="/login">Find work</Link>
                  <Link href="/login">Hire crew</Link>
                  <Link href="/blog">Blog</Link>
                </div>
              </div>
              <div className="space-y-2">
                <p className="font-semibold">Company</p>
                <div className="flex flex-col gap-1.5 text-[#0A0A0A]/70">
                  <Link href="#about">About</Link>
                  <Link href="#roles">Roles</Link>
                  <Link href="/login">Sign in</Link>
                </div>
              </div>
              <div className="space-y-2">
                <p className="font-semibold">Legal</p>
                <div className="flex flex-col gap-1.5 text-[#0A0A0A]/70">
                  <Link href="/welcome">Privacy</Link>
                  <Link href="/welcome">Terms</Link>
                  <Link href="/welcome">18+ Policy</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#0A0A0A]/8 pt-5 text-[11px] text-[#0A0A0A]/55">
            <span>© 2026 Crewor. All rights reserved.</span>
            <span>Built for India&apos;s event crews</span>
          </div>

          <p
            aria-hidden="true"
            className="font-display pointer-events-none mt-2 select-none text-center text-[20vw] leading-[0.82] font-semibold tracking-[-0.05em] text-[#0A0A0A]/[0.045] sm:text-[130px] lg:text-[180px]"
          >
            Crewor
          </p>
        </div>
      </footer>
    </div>
  );
}
