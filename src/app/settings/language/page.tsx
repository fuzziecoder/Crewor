"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { LOCALE_LABELS, TRANSLATIONS, type Locale } from "@/lib/i18n/translations";

export default function LanguageSettingsPage() {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("crewor_locale") as Locale | null;
      if (saved === "en" || saved === "ta" || saved === "hi") setLocale(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  function pick(next: Locale) {
    setLocale(next);
    try {
      window.localStorage.setItem("crewor_locale", next);
    } catch {
      // ignore storage errors
    }
  }

  const t = TRANSLATIONS[locale];

  return (
    <AppShell title={t.language} subtitle="English · தமிழ் · हिन्दी (saved persistently)">
      <div className="space-y-2.5">
        {(["en", "ta", "hi"] as Locale[]).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => pick(code)}
            className={`flex w-full items-center justify-between rounded-[16px] border px-4 py-3.5 text-left transition ${
              locale === code
                ? "border-[var(--surface-obsidian)] bg-[var(--surface-paper)] font-semibold"
                : "border-[var(--border-hairline)] bg-[var(--surface-paper)] text-[var(--text-ash)]"
            }`}
          >
            <span>{LOCALE_LABELS[code]}</span>
            {locale === code ? <Badge tone="mint">Active</Badge> : null}
          </button>
        ))}
      </div>

      <Card variant="paper" className="space-y-1.5 text-xs">
        <p className="font-medium text-[var(--text-ink)]">Live preview</p>
        <p>{t.zero_fee_banner}</p>
        <p className="text-[var(--text-ash)]">{t.no_aadhaar}</p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Badge tone="neutral">{t.nav_home}</Badge>
          <Badge tone="neutral">{t.nav_map}</Badge>
          <Badge tone="neutral">{t.nav_chat}</Badge>
          <Badge tone="neutral">{t.nav_saved}</Badge>
          <Badge tone="lime">{t.apply_free}</Badge>
        </div>
      </Card>
    </AppShell>
  );
}
