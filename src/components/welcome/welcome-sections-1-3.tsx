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

const HERO_CHIPS = [
  { label: "Weddings", cls: "bg-[#FCE7F3] text-[#111315] border-[#F9A8D4]/50", delay: "0s" },
  { label: "Tech Summits", cls: "bg-[#E0E7FF] text-[#111315] border-[#A5B4FC]/50", delay: "0.4s" },
  { label: "Concerts", cls: "bg-[#DCFCE7] text-[#111315] border-[#86EFAC]/60", delay: "0.8s" },
  { label: "Corporate", cls: "bg-[#FEF3C7] text-[#111315] border-[#FCD34D]/55", delay: "1.2s" },
  { label: "Promotions", cls: "bg-[#E0F2FE] text-[#111315] border-[#7DD3FC]/55", delay: "1.6s" },
];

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
    <div ref={rootRef} className="bg-crewor-app min-h-dvh overflow-x-clip text-[var(--text-ink)]">
      {/* SECTION 1: NAV */}
      <header
        className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
          navHidden && !mobileMenuOpen ? "-translate-y-full" : "translate-y-0"
        } ${
          navSolid || mobileMenuOpen
            ? "border-b border-[var(--border-hairline)] bg-[var(--surface-paper)]/92 backdrop-blur-md"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 lg:px-8">
          <Link href="/welcome" className="inline-flex items-center">
            <Image
              src="/brand/crewor-wordmark-dark.svg"
              alt="Crewor"
              width={126}
              height={26}
              priority
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full border border-white/70 bg-white/65 p-1 backdrop-blur-md md:flex"
          >
            <Link
              href="#about"
              onClick={() => setActiveNav("workers")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "workers"
                  ? "bg-[var(--surface-obsidian)] font-semibold text-white"
                  : "text-[var(--text-ink)]/80 hover:text-[var(--text-ink)]"
              }`}
            >
              {activeNav === "workers" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
              ) : null}
              Volunteer
            </Link>
            <Link
              href="#roles"
              onClick={() => setActiveNav("agencies")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "agencies"
                  ? "bg-[var(--surface-obsidian)] font-semibold text-white"
                  : "text-[var(--text-ink)]/80 hover:text-[var(--text-ink)]"
              }`}
            >
              {activeNav === "agencies" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
              ) : null}
              Hire crew
            </Link>
            <Link
              href="/blog"
              onClick={() => setActiveNav("blog")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition ${
                activeNav === "blog"
                  ? "bg-[var(--surface-obsidian)] font-semibold text-white"
                  : "text-[var(--text-ink)]/80 hover:text-[var(--text-ink)]"
              }`}
            >
              {activeNav === "blog" ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-mint)]" />
              ) : null}
              Blog
            </Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link href="/signin" className="text-xs font-medium text-[var(--text-ink)]/80 hover:text-[var(--text-ink)]">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-[var(--surface-obsidian)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--surface-obsidian-soft)]"
            >
              Sign up
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-white/80 text-sm text-[var(--text-ink)] md:hidden"
          >
            {mobileMenuOpen ? "×" : "≡"}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-paper)] px-4 py-4 text-sm text-[var(--text-ink)] md:hidden">
            <Link href="#about" onClick={() => setMobileMenuOpen(false)}>
              Volunteer
            </Link>
            <Link href="#roles" onClick={() => setMobileMenuOpen(false)}>
              Hire crew
            </Link>
            <Link href="/blog" onClick={() => setMobileMenuOpen(false)}>
              Blog
            </Link>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link
                href="/signin"
                className="flex items-center justify-center rounded-full border border-[var(--border-hairline)] py-2.5 text-xs font-medium"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] py-2.5 text-xs font-semibold text-white"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* SECTION 2: HERO (Full edge-to-edge width + ambient Aurora glow + floating pastel chips + 3-card Bento preview) */}
      <section className="hero-section relative flex min-h-dvh w-full flex-col justify-center overflow-x-clip px-4 pt-24 pb-16 sm:px-6 lg:px-10 lg:pt-28">
        {/* Soft ambient Aurora orbs spanning full viewport width (zero side gaps) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-24 h-[520px] w-[520px] rounded-full bg-[var(--aurora-pink)]/50 blur-[110px]" />
          <div className="absolute top-12 -right-24 h-[480px] w-[480px] rounded-full bg-[var(--aurora-mint)]/40 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 h-[380px] w-[480px] rounded-full bg-[var(--aurora-lime)]/40 blur-[120px]" />
        </div>

        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center gap-6 text-center">
          <h1 className="font-display max-w-4xl text-[2.75rem] leading-[1.02] font-medium tracking-[-0.035em] text-[var(--text-ink)] sm:text-6xl lg:text-[4.6rem]">
            <span className="block overflow-hidden">
              <span className="hero-line block">Event crews, without</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block">
                the{" "}
                <span className="rounded-[18px] bg-[var(--accent-volt)] px-3 py-0.5 sm:rounded-[22px]">
                  WhatsApp chaos.
                </span>
              </span>
            </span>
          </h1>

          <p className="hero-float max-w-xl text-sm leading-relaxed text-[var(--text-ash)] sm:text-base">
            Verified agencies post shifts, crews apply free in one tap, confirmed teams coordinate in private event groups, and attendance &amp; pay stay tracked clearly.
          </p>

          <div className="hero-float flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/signup"
              className="rounded-full bg-[var(--surface-obsidian)] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--surface-obsidian-soft)]"
            >
              Volunteer →
            </Link>
            <Link
              href="/signup"
              className="rounded-full border border-[var(--border-hairline)] bg-white/90 px-7 py-3.5 text-sm font-medium text-[var(--text-ink)] backdrop-blur-md transition hover:border-[var(--surface-obsidian)]"
            >
              Hire a crew
            </Link>
          </div>

          <div className="hero-float flex flex-wrap justify-center gap-2.5 pt-2">
            {HERO_CHIPS.map((chip) => (
              <span
                key={chip.label}
                style={{ animationDelay: chip.delay }}
                className={`inline-flex animate-[floatChip_5s_ease-in-out_infinite] items-center rounded-2xl border px-4 py-2 font-mono text-[11px] font-medium ${chip.cls}`}
              >
                {chip.label}
              </span>
            ))}
          </div>
          <style jsx>{`
            @keyframes floatChip {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-6px); }
            }
          `}</style>
        </div>

        {/* Distinct 3-card Bento preview strip showcasing live shifts, QR pass & tracked pay */}
        <div className="relative mx-auto mt-12 grid w-full max-w-6xl grid-cols-1 gap-3.5 md:grid-cols-3 lg:mt-14">
          <div className="hero-float hero-parallax flex min-h-[168px] flex-col justify-between rounded-[26px] bg-[var(--surface-obsidian)] p-5 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[var(--accent-volt)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-ink)] uppercase">
                Live shift
              </span>
              <span className="font-mono text-[11px] text-white/60">Chennai · 8 spots</span>
            </div>
            <div>
              <p className="font-display text-xl leading-snug font-medium">
                Grand Wedding Catering Crew
              </p>
              <p className="mt-1 text-xs text-white/70">₹1,200 / shift · Dinner &amp; return cab</p>
            </div>
          </div>

          <div className="hero-float hero-parallax flex min-h-[168px] flex-col justify-between rounded-[26px] border border-[var(--border-hairline)] bg-white p-5 text-[var(--text-ink)]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[var(--surface-canvas)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-ink)] uppercase">
                QR Check-in
              </span>
              <span className="h-2 w-2 rounded-full bg-[var(--accent-mint)]" />
            </div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-xl leading-snug font-medium">
                  Verified attendance
                </p>
                <p className="mt-1 text-xs text-[var(--text-ash)]">
                  One scan logs shift time with audit history.
                </p>
              </div>
              <div className="grid h-11 w-11 shrink-0 grid-cols-3 gap-0.5 rounded-[10px] bg-[var(--surface-canvas)] p-1.5">
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
                <span className="rounded-[2px] bg-[var(--accent-mint)]" />
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
                <span className="rounded-[2px] bg-transparent" />
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
                <span className="rounded-[2px] bg-[var(--accent-mint)]" />
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
                <span className="rounded-[2px] bg-[var(--surface-obsidian)]" />
              </div>
            </div>
          </div>

          <div className="hero-float hero-parallax flex min-h-[168px] flex-col justify-between rounded-[26px] bg-[var(--accent-volt)] p-5 text-[var(--text-ink)]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/75 px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-ink)] uppercase">
                Pay tracked
              </span>
              <span className="font-mono text-[11px] font-semibold">₹0 fee</span>
            </div>
            <div>
              <p className="font-display text-3xl font-medium tracking-tight">₹1,500</p>
              <p className="mt-1 text-xs text-[var(--text-ink)]/75">
                Agreed amount visible upfront. Dispute mismatch anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ABOUT (Rounded white section with flat crisp cards) */}
      <section
        id="about"
        className="about-section mx-auto max-w-6xl rounded-[32px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-4 py-14 text-[var(--text-ink)] lg:rounded-[36px] lg:px-10 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="overflow-hidden rounded-[28px] bg-[var(--surface-bone)]">
              <div className="about-image-scale bg-crewor-aurora flex aspect-[16/11] w-full flex-col justify-between p-6 text-[var(--text-ink)]">
                <span className="w-fit rounded-full border border-white/70 bg-white/60 px-3 py-1 font-mono text-[10px] tracking-[0.16em] uppercase backdrop-blur-md">
                  Verified Crew Platform
                </span>
                <p className="font-display max-w-xs text-2xl font-medium leading-tight">
                  One place for shifts, briefings, attendance, and payouts.
                </p>
              </div>
            </div>

            <div className="about-reveal space-y-4">
              <p className="font-mono text-[11px] tracking-[0.2em] text-[var(--text-ash)] uppercase">
                01 / About Crewor
              </p>
              <h2 className="font-display text-3xl leading-[1.08] font-medium tracking-[-0.025em] sm:text-4xl">
                Built to replace messy staffing groups with clear, verified work.
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-[var(--text-ash)]">
                Every shift shows its role, venue map, dress code, benefits, and pay upfront. Workers never pay to apply, phone numbers stay private until selection and consent, and agencies publish only after verification.
              </p>
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-obsidian)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--surface-obsidian-soft)]"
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
                        ? "bg-[var(--surface-obsidian)] text-white"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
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
                        ? "bg-[var(--surface-obsidian)] text-white"
                        : "border border-[var(--border-hairline)] bg-[var(--surface-canvas)] text-[var(--text-ink)]"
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

            <div className="flex items-center justify-between rounded-[20px] bg-[var(--accent-volt)] px-5 py-4 text-[var(--text-ink)]">
              <span className="font-display text-sm font-semibold">
                Ready for your next shift?
              </span>
              <Link href="/signup" className="text-sm font-semibold underline underline-offset-4">
                View all →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
