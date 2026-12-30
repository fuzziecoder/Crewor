"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface RoleCard {
  id: string;
  label: string;
  role: string;
  summary: string;
  detail: string;
  tone: "dark" | "light";
}

const ROLE_CARDS: RoleCard[] = [
  {
    id: "promoter",
    label: "01",
    role: "Promoter",
    summary: "Brand launches, sampling & mall activations",
    detail: "Clear shift hours, briefing notes, uniform details, and direct check-in with your team leader.",
    tone: "dark",
  },
  {
    id: "usher",
    label: "02",
    role: "Usher",
    summary: "Concerts, conferences & VIP registration desks",
    detail: "Know your gate assignment, venue map, and reporting time inside the private event group.",
    tone: "light",
  },
  {
    id: "catering",
    label: "03",
    role: "Catering",
    summary: "Weddings, banquets & corporate hospitality",
    detail: "Transparent day rates, meal/transport benefits listed upfront, and tracked payouts.",
    tone: "light",
  },
  {
    id: "leader",
    label: "04",
    role: "Team Leader",
    summary: "On-site QR attendance & issue coordination",
    detail: "Scan crew passes with duplicate protection, log audited corrections, and resolve issues fast.",
    tone: "dark",
  },
];

const HERO_CHIPS = ["Weddings", "Tech Summits", "Concerts", "Corporate", "Promotions"];

function CornerBracketLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex items-center justify-center px-5 py-3 text-sm font-medium transition-opacity hover:opacity-85 ${className}`}
    >
      <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-current" />
      <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t-2 border-r-2 border-current" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-current" />
      <span className="pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 border-r-2 border-b-2 border-current" />
      {children}
    </Link>
  );
}

export function WelcomeSections1To3() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [navSolid, setNavSolid] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<string>("promoter");
  const [activeNav, setActiveNav] = useState<"workers" | "agencies" | "blog">("workers");

  // Section 1: Nav scroll state (transparent over hero, solid after 80px, hide down / show up)
  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      setNavSolid(y > 80);
      if (y > 160 && y > lastY + 4) {
        setNavHidden(true);
      } else if (y < lastY - 4 || y <= 160) {
        setNavHidden(false);
      }
      lastY = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GSAP animations scoped strictly to /welcome, respecting prefers-reduced-motion
  useGSAP(
    () => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) {
        gsap.set(".hero-line, .hero-float, .about-reveal", { opacity: 1, y: 0, scale: 1 });
        return;
      }

      // Section 2: Hero line mask reveal (0.8s, 0.08s stagger)
      gsap.from(".hero-line", {
        yPercent: 110,
        opacity: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: "power3.out",
      });

      gsap.from(".hero-float", {
        opacity: 0,
        y: 24,
        duration: 0.7,
        stagger: 0.08,
        delay: 0.25,
        ease: "power2.out",
      });

      // Light scroll parallax on hero floating cards
      gsap.utils.toArray<HTMLElement>(".hero-parallax").forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -36 : -18,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero-section",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });

      // Section 3: About B&W image subtle scale on scroll
      gsap.fromTo(
        ".about-image-scale",
        { scale: 1.08 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".about-section",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );

      gsap.from(".about-reveal", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".about-section",
          start: "top 78%",
          once: true,
        },
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="min-h-dvh overflow-x-clip bg-[#0A0A0A] text-white">
      {/* SECTION 1: NAV */}
      <header
        className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
          navHidden && !mobileMenuOpen ? "-translate-y-full" : "translate-y-0"
        } ${
          navSolid || mobileMenuOpen
            ? "border-b border-white/10 bg-[#0A0A0A]/95 backdrop-blur-md"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 lg:px-8">
          <Link href="/welcome" className="inline-flex items-center">
            <Image
              src="/brand/crewor-wordmark-light.svg"
              alt="Crewor"
              width={126}
              height={26}
              priority
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full bg-white/10 p-1 backdrop-blur-md md:flex"
          >
            <Link
              href="#about"
              onClick={() => setActiveNav("workers")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "workers"
                  ? "bg-[#A3EA75] font-semibold text-[#0A0A0A]"
                  : "text-white/85 hover:text-white"
              }`}
            >
              {activeNav === "workers" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[#0A0A0A]" />
              ) : null}
              Find work
            </Link>
            <Link
              href="#roles"
              onClick={() => setActiveNav("agencies")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "agencies"
                  ? "bg-[#A3EA75] font-semibold text-[#0A0A0A]"
                  : "text-white/85 hover:text-white"
              }`}
            >
              {activeNav === "agencies" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[#0A0A0A]" />
              ) : null}
              Hire crew
            </Link>
            <Link
              href="/blog"
              onClick={() => setActiveNav("blog")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "blog"
                  ? "bg-[#A3EA75] font-semibold text-[#0A0A0A]"
                  : "text-white/85 hover:text-white"
              }`}
            >
              {activeNav === "blog" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[#0A0A0A]" />
              ) : null}
              Blog
            </Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link href="/login" className="text-xs font-medium text-white/85 hover:text-white">
              Log in
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-[#A3EA75] px-4 py-2 text-xs font-semibold text-[#0A0A0A] transition hover:brightness-95"
            >
              Sign up
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-sm md:hidden"
          >
            {mobileMenuOpen ? "×" : "≡"}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="flex flex-col gap-3 border-t border-white/10 bg-[#0A0A0A] px-4 py-4 text-sm md:hidden">
            <Link href="#about" onClick={() => setMobileMenuOpen(false)}>
              Find work
            </Link>
            <Link href="#roles" onClick={() => setMobileMenuOpen(false)}>
              Hire crew
            </Link>
            <Link href="/blog" onClick={() => setMobileMenuOpen(false)}>
              Blog
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/login"
                className="flex items-center justify-center rounded-full border border-white/25 py-2.5 text-xs font-medium"
              >
                Log in
              </Link>
              <Link
                href="/login"
                className="flex items-center justify-center rounded-full bg-[#A3EA75] py-2.5 text-xs font-semibold text-[#0A0A0A]"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* SECTION 2: HERO */}
      <section className="hero-section relative mx-auto flex min-h-dvh max-w-6xl flex-col justify-between px-4 pt-28 pb-12 lg:px-8 lg:pt-36">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-7 lg:col-span-7">
            <p className="font-mono text-[11px] tracking-[0.2em] text-white/60 uppercase">
              00 / Event Staffing · India
            </p>

            <h1 className="font-display text-[2.75rem] leading-[0.98] font-medium tracking-[-0.03em] sm:text-6xl lg:text-7xl">
              <span className="block overflow-hidden">
                <span className="hero-line block">Event crews,</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line block">without the</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line block text-[#A3EA75]">WhatsApp chaos.</span>
              </span>
            </h1>

            <p className="hero-float max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
              Verified agencies post shifts, crews apply free in one tap, confirmed teams coordinate in private event groups, and attendance &amp; pay stay tracked clearly.
            </p>

            <div className="hero-float flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="rounded-full bg-[#A3EA75] px-7 py-3.5 text-sm font-semibold text-[#0A0A0A] transition hover:brightness-95"
              >
                Find work →
              </Link>
              <CornerBracketLink href="/login" className="text-white">
                Hire crew
              </CornerBracketLink>
            </div>

            <div className="hero-float flex flex-wrap gap-2 pt-2">
              {HERO_CHIPS.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-[11px] text-white/80"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {/* Floating B&W placeholder event cards with scroll parallax */}
          <div className="relative grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="hero-float hero-parallax overflow-hidden rounded-[24px] border border-white/15 bg-neutral-900">
              <div className="aspect-[4/5] bg-[radial-gradient(circle_at_30%_25%,#555_0%,#191919_65%,#0A0A0A_100%)] p-4 flex flex-col justify-between">
                <span className="font-mono text-[10px] tracking-widest text-white/60 uppercase">
                  Photo placeholder
                </span>
                <div>
                  <p className="font-mono text-[10px] text-[#A3EA75]">PAID SHIFT</p>
                  <p className="font-display text-lg font-medium leading-tight">
                    Stage &amp; Registration Crew
                  </p>
                </div>
              </div>
            </div>
            <div className="hero-float hero-parallax mt-8 overflow-hidden rounded-[24px] border border-white/15 bg-neutral-900">
              <div className="aspect-[4/5] bg-[radial-gradient(circle_at_70%_20%,#666_0%,#222_60%,#0A0A0A_100%)] p-4 flex flex-col justify-between">
                <span className="font-mono text-[10px] tracking-widest text-white/60 uppercase">
                  Photo placeholder
                </span>
                <div>
                  <p className="font-mono text-[10px] text-white/70">VERIFIED AGENCY</p>
                  <p className="font-display text-lg font-medium leading-tight">
                    Banquet &amp; Hospitality
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <a
          href="#about"
          aria-label="Scroll to about section"
          className="hero-float mt-10 inline-flex w-fit items-center gap-2 font-mono text-[11px] tracking-widest text-white/60 uppercase hover:text-white"
        >
          <span>Scroll</span>
          <span className="inline-block animate-bounce">↓</span>
        </a>
      </section>

      {/* SECTION 3: ABOUT (Rounded white section with large B&W visual, statement & interactive role cards) */}
      <section
        id="about"
        className="about-section mx-auto max-w-6xl rounded-t-[36px] bg-white px-4 py-14 text-[#0A0A0A] lg:rounded-[40px] lg:px-10 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden rounded-[28px] bg-[#EDEDED]">
              <div className="about-image-scale flex aspect-[16/11] w-full flex-col justify-between bg-[linear-gradient(135deg,#111_0%,#3A3A3A_48%,#888_100%)] p-6 text-white grayscale">
                <span className="font-mono text-[10px] tracking-[0.2em] text-white/70 uppercase">
                  B&amp;W Event Crew Photography Placeholder
                </span>
                <p className="font-display max-w-xs text-2xl font-medium leading-tight">
                  One place for shifts, briefings, attendance, and payouts.
                </p>
              </div>
            </div>

            <div className="about-reveal space-y-4">
              <p className="font-mono text-[11px] tracking-[0.2em] text-[#0A0A0A]/55 uppercase">
                01 / About Crewor
              </p>
              <h2 className="font-display text-3xl leading-[1.08] font-medium tracking-[-0.025em] sm:text-4xl">
                Built to replace messy staffing groups with clear, verified work.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-[#0A0A0A]/70">
                Every shift shows its role, venue map, dress code, benefits, and pay upfront. Workers never pay to apply, phone numbers stay private until selection and consent, and agencies publish only after verification.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#A3EA75] px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] transition hover:brightness-95"
              >
                Explore more →
              </Link>
            </div>
          </div>

          {/* Asymmetric Role Cards (desktop expands hovered/tapped card; mobile stacks cleanly) */}
          <div id="roles" className="flex flex-col gap-3 lg:col-span-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:h-[240px]">
              {ROLE_CARDS.slice(0, 2).map((card) => {
                const isActive = activeRole === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onMouseEnter={() => setActiveRole(card.id)}
                    onClick={() => setActiveRole(card.id)}
                    className={`flex flex-col justify-between rounded-[24px] p-5 text-left transition-all duration-300 lg:flex-1 ${
                      isActive ? "lg:flex-[1.65]" : ""
                    } ${
                      card.tone === "dark"
                        ? "bg-[#0A0A0A] text-white"
                        : "border border-[#0A0A0A]/10 bg-[#EDEDED] text-[#0A0A0A]"
                    }`}
                  >
                    <span className="font-mono text-[10px] tracking-widest opacity-60">
                      {card.label}
                    </span>
                    <div className="mt-6 space-y-1.5">
                      <h3 className="font-display text-2xl font-medium">{card.role}</h3>
                      <p className="text-xs opacity-75">{card.summary}</p>
                      <p
                        className={`overflow-hidden text-xs leading-relaxed transition-all duration-300 ${
                          isActive ? "max-h-24 pt-1 opacity-85" : "max-h-0 opacity-0 lg:max-h-0"
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:h-[240px]">
              {ROLE_CARDS.slice(2, 4).map((card) => {
                const isActive = activeRole === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onMouseEnter={() => setActiveRole(card.id)}
                    onClick={() => setActiveRole(card.id)}
                    className={`flex flex-col justify-between rounded-[24px] p-5 text-left transition-all duration-300 lg:flex-1 ${
                      isActive ? "lg:flex-[1.65]" : ""
                    } ${
                      card.tone === "dark"
                        ? "bg-[#0A0A0A] text-white"
                        : "border border-[#0A0A0A]/10 bg-[#EDEDED] text-[#0A0A0A]"
                    }`}
                  >
                    <span className="font-mono text-[10px] tracking-widest opacity-60">
                      {card.label}
                    </span>
                    <div className="mt-6 space-y-1.5">
                      <h3 className="font-display text-2xl font-medium">{card.role}</h3>
                      <p className="text-xs opacity-75">{card.summary}</p>
                      <p
                        className={`overflow-hidden text-xs leading-relaxed transition-all duration-300 ${
                          isActive ? "max-h-24 pt-1 opacity-85" : "max-h-0 opacity-0 lg:max-h-0"
                        }`}
                      >
                        {card.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-[20px] bg-[#A3EA75] px-5 py-4 text-[#0A0A0A]">
              <span className="font-display text-sm font-semibold">
                Ready for your next shift?
              </span>
              <Link href="/login" className="text-sm font-semibold underline underline-offset-4">
                View all →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
