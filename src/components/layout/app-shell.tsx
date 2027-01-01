"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";
import type { AppRole } from "@/lib/auth/session";

interface NavItem {
  href: string;
  label: string;
  icon: "home" | "map" | "chat" | "saved" | "events" | "create" | "team" | "scan" | "issues" | "profile";
  isCenter?: boolean;
}

const NAV_BY_ROLE: Record<AppRole, NavItem[]> = {
  worker: [
    { href: "/events", label: "Home", icon: "home" },
    { href: "/map", label: "Map", icon: "map" },
    { href: "/chats", label: "Chat", icon: "chat" },
    { href: "/schedule", label: "Shifts", icon: "events" },
  ],
  agency: [
    { href: "/agency", label: "Home", icon: "home" },
    { href: "/agency/events", label: "Events", icon: "events" },
    { href: "/agency/scan", label: "Scan", icon: "scan" },
    { href: "/chats", label: "Chat", icon: "chat" },
  ],
  team_leader: [
    { href: "/leader/team", label: "Team", icon: "team" },
    { href: "/leader/scan", label: "Scan", icon: "scan" },
    { href: "/leader/issues", label: "Issues", icon: "issues" },
  ],
};

function getHomeHref(role: AppRole): string {
  if (role === "agency") return "/agency";
  if (role === "team_leader") return "/leader/team";
  return "/events";
}

function isNavItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/agency" || href === "/events" || href === "/agency/events") {
    return false;
  }
  return pathname.startsWith(`${href}/`);
}

// Lightweight module cache updated whenever the server explicitly passes a role or /api/auth/role responds.
let cachedClientRole: AppRole | null = null;
let roleFetchPromise: Promise<AppRole | null> | null = null;

export function resetCachedClientRole() {
  cachedClientRole = null;
}

export function useResolvedAppRole(): AppRole {
  const [role, setRole] = useState<AppRole>(() => cachedClientRole ?? "worker");
  useEffect(() => {
    let cancelled = false;
    fetchResolvedRole().then((serverRole) => {
      if (!cancelled && serverRole) {
        setRole(serverRole);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return role;
}

const DEFAULT_ROLE_FALLBACK: AppRole = "worker";
function fetchResolvedRole(): Promise<AppRole | null> {
  if (!roleFetchPromise) {
    roleFetchPromise = fetch("/api/auth/role", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { role?: AppRole | null } | null) => {
        const nextRole: AppRole | null =
          data?.role === "agency" || data?.role === "team_leader" || data?.role === "worker"
            ? data.role
            : null;
        cachedClientRole = nextRole;
        return nextRole;
      })
      .catch(() => null)
      .finally(() => {
        roleFetchPromise = null;
      });
  }
  return roleFetchPromise;
}

function NavIcon({ icon, active }: { icon: NavItem["icon"]; active: boolean }) {
  const stroke = active ? "#1A1E1F" : "rgba(255,255,255,0.78)";
  switch (icon) {
    case "home":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
      );
    case "map":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      );
    case "chat":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        </svg>
      );
    case "saved":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill={active ? "#1A1E1F" : "none"} stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20.5 4.9 13.6a4.8 4.8 0 0 1 6.8-6.8L12 7.1l.3-.3a4.8 4.8 0 1 1 6.8 6.8L12 20.5Z" />
        </svg>
      );
    case "events":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
      );
    case "scan":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M4 12h16" />
        </svg>
      );
    case "issues":
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16h.01" />
        </svg>
      );
    default:
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 19a6 6 0 0 1 12 0" />
          <circle cx="17" cy="9" r="2.2" />
          <path d="M16 14a4.5 4.5 0 0 1 5 4.5" />
        </svg>
      );
  }
}

export function AppShell({
  role,
  title,
  subtitle,
  rightSlot,
  children,
  showBottomNav = true,
  hideHeader = false,
}: {
  role?: AppRole;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  showBottomNav?: boolean;
  hideHeader?: boolean;
}) {
  const pathname = usePathname();
  const [resolvedRole, setResolvedRole] = useState<AppRole>(() => role ?? cachedClientRole ?? DEFAULT_ROLE_FALLBACK);

  useEffect(() => {
    if (role) {
      cachedClientRole = role;
      setResolvedRole(role);
      return;
    }

    let cancelled = false;
    fetchResolvedRole().then((serverRole) => {
      if (!cancelled && serverRole) {
        setResolvedRole(serverRole);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [role, pathname]);

  const effectiveRole: AppRole = role ?? resolvedRole;
  const navItems = NAV_BY_ROLE[effectiveRole];
  const homeHref = getHomeHref(effectiveRole);

  return (
    <div className="bg-crewor-app mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-safe pb-28 lg:max-w-6xl lg:px-8 lg:pb-12">
      {!hideHeader ? (
        <header className="sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-3 bg-[var(--surface-canvas)]/92 px-4 py-2.5 backdrop-blur-md lg:-mx-8 lg:border-b lg:border-[var(--border-hairline)] lg:px-8 lg:py-3">
          <div className="flex items-center gap-6">
            <Link href={homeHref} aria-label={effectiveRole === "agency" ? "Agency home" : effectiveRole === "team_leader" ? "Team home" : "Events home"}>
              <Image
                src="/brand/crewor-wordmark-dark.svg"
                alt="crewor"
                width={116}
                height={24}
                priority
              />
            </Link>

            {/* Desktop inline navigation (replaces floating mobile dock on lg+) */}
            {showBottomNav ? (
              <nav
                aria-label="Desktop navigation"
                className="hidden items-center gap-1 lg:flex"
              >
                {navItems.map((item) => {
                  const active = isNavItemActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                        item.isCenter
                          ? "bg-[var(--accent-volt)] text-[var(--text-ink)] hover:brightness-95"
                          : active
                          ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                          : "text-[var(--text-ash)] hover:bg-[var(--surface-bone)] hover:text-[var(--text-ink)]"
                      }`}
                    >
                      {item.isCenter ? "+ Create" : item.label}
                    </Link>
                  );
                })}
              </nav>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {rightSlot}
            {/* Profile moved to top-right on both mobile and desktop */}
            <Link
              href="/profile"
              aria-label="Profile"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                pathname === "/profile"
                  ? "border-[var(--surface-obsidian)] bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ink)]"
              }`}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20a8 8 0 0 1 16 0" />
              </svg>
            </Link>
          </div>
        </header>
      ) : null}

      {title ? (
        <div className="app-enter mb-3 space-y-0.5">
          <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
            {title}
          </h1>
          {subtitle ? <p className="text-xs text-[var(--text-ash)]">{subtitle}</p> : null}
        </div>
      ) : null}

      <main className="app-enter flex flex-1 flex-col gap-3">{children}</main>

      {showBottomNav ? (
        <div className="pb-safe pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto flex w-full max-w-md justify-center px-5 lg:hidden">
          <nav
            aria-label="App navigation"
            className="pointer-events-auto flex w-full items-center justify-around rounded-full bg-[var(--surface-obsidian)] px-3 py-2.5"
          >
            {navItems.map((item) => {
              const active = isNavItemActive(pathname, item.href);

              if (item.isCenter) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label="Create event"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-volt)] text-xl font-semibold text-[var(--surface-obsidian)] transition active:scale-95"
                  >
                    +
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className={`flex h-11 w-11 items-center justify-center rounded-full transition ${
                    active ? "bg-[var(--surface-paper)]" : "hover:bg-white/10"
                  }`}
                >
                  <NavIcon icon={item.icon} active={active} />
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
