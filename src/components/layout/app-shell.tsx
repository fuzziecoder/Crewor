"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import type { AppRole } from "@/lib/auth/session";

interface NavItem {
  href: string;
  label: string;
  isCenter?: boolean;
}

const NAV_BY_ROLE: Record<AppRole, NavItem[]> = {
  worker: [
    { href: "/events", label: "Home" },
    { href: "/map", label: "Map" },
    { href: "/schedule", label: "My Shifts" },
    { href: "/chats", label: "Chats" },
    { href: "/profile", label: "Profile" },
  ],
  agency: [
    { href: "/agency", label: "Home" },
    { href: "/agency/events", label: "Events" },
    { href: "/agency/events/new", label: "+", isCenter: true },
    { href: "/chats", label: "Chats" },
    { href: "/profile", label: "Profile" },
  ],
  team_leader: [
    { href: "/leader/team", label: "My Team" },
    { href: "/leader/scan", label: "Scan" },
    { href: "/leader/issues", label: "Issues" },
    { href: "/profile", label: "Profile" },
  ],
};

export function AppShell({
  role = "worker",
  title,
  subtitle,
  rightSlot,
  children,
  showBottomNav = true,
}: {
  role?: AppRole;
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  showBottomNav?: boolean;
}) {
  const pathname = usePathname();
  const navItems = NAV_BY_ROLE[role];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-safe pb-28">
      <header className="sticky top-0 z-30 -mx-4 mb-4 flex items-center justify-between gap-2 bg-[var(--surface-pearl)]/75 px-4 py-2.5 backdrop-blur-lg">
        <Image
          src="/brand/crewor-wordmark-dark.svg"
          alt="crewor"
          width={116}
          height={24}
          priority
        />
        {rightSlot ?? null}
      </header>

      {title ? (
        <div className="app-enter mb-3 space-y-0.5">
          <h1 className="font-display text-2xl font-normal tracking-tight text-[var(--text-ink)]">
            {title}
          </h1>
          {subtitle ? <p className="text-xs text-[var(--text-ash)]">{subtitle}</p> : null}
        </div>
      ) : null}

      <main className="app-enter flex flex-1 flex-col gap-3">{children}</main>

      {showBottomNav ? (
        <nav
          aria-label="App navigation"
          className="pb-safe fixed right-0 bottom-0 left-0 z-40 mx-auto flex w-full max-w-md items-center justify-around border-t border-[var(--border-glass)] bg-[var(--surface-paper)]/92 px-2 pt-2 backdrop-blur-xl"
        >
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/agency" &&
                item.href !== "/events" &&
                pathname.startsWith(`${item.href}/`));

            if (item.isCenter) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label="Create event"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-obsidian)] text-xl font-medium text-[var(--text-on-dark)] transition active:scale-95"
                >
                  +
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-2 text-[11px] font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                    : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
