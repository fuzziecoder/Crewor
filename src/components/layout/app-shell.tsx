"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

interface NavItem {
  href: string;
  label: string;
}

const WORKER_NAV: NavItem[] = [
  { href: "/events", label: "Explore" },
  { href: "/applications", label: "Applied" },
  { href: "/schedule", label: "Schedule" },
  { href: "/pass", label: "QR Pass" },
  { href: "/profile", label: "Profile" },
];

export function AppShell({
  title,
  subtitle,
  rightSlot,
  children,
  showBottomNav = true,
}: {
  title?: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  showBottomNav?: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pt-5 pb-28">
      <header className="mb-5 flex items-center justify-between gap-2">
        <Link href="/" className="inline-flex items-center gap-2">
          <Image
            src="/brand/crewor-wordmark-dark.svg"
            alt="crewor"
            width={136}
            height={28}
            priority
          />
        </Link>
        {rightSlot ?? (
          <Link
            href="/agency"
            className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 py-1.5 text-xs font-medium text-[var(--text-ink)] backdrop-blur-md"
          >
            Agency
          </Link>
        )}
      </header>

      {title ? (
        <div className="mb-4 space-y-1">
          <h1 className="font-display text-2xl font-normal tracking-tight text-[var(--text-ink)]">
            {title}
          </h1>
          {subtitle ? <p className="text-xs text-[var(--text-ash)]">{subtitle}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-3">{children}</div>

      {showBottomNav ? (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-24px)] max-w-[416px] -translate-x-1/2 items-center justify-between rounded-full border border-[var(--border-glass)] bg-[var(--surface-paper)]/90 px-2 py-2 backdrop-blur-xl"
        >
          {WORKER_NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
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
