"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { profileOnboardingSchema } from "@/lib/validation/auth";
import type { AppSession } from "@/lib/auth/session";

export function ProfileClient({ session }: { session: AppSession }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(session.name ?? "");
  const [dob, setDob] = useState(session.dob ?? "2002-04-15");
  const [city, setCity] = useState(session.city ?? "");
  const [phoneConsent, setPhoneConsent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    const parsed = profileOnboardingSchema.safeParse({
      display_name: displayName,
      dob,
      city,
      skills: [],
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }
    setError(null);
    setSaved(true);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <AppShell role={session.role} title="Profile">
      <div className="flex flex-wrap gap-2">
        <Badge tone="ink">{session.role.replace("_", " ")}</Badge>
        <Badge tone="mint">18+ · No Aadhaar</Badge>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {saved ? (
        <Card variant="glass" className="text-xs font-medium text-[var(--text-ink)]">
          Saved.
        </Card>
      ) : null}

      <Card variant="paper">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Name">
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="Date of birth" hint="18+ only">
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="City">
            <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClassName} />
          </Field>
          <label className="flex items-start gap-2.5 rounded-[12px] bg-[var(--surface-bone)] p-3 text-xs">
            <input
              type="checkbox"
              checked={phoneConsent}
              onChange={(e) => setPhoneConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>Share my phone only after I am selected and agree.</span>
          </label>
          <Button type="submit" fullWidth>
            Save profile
          </Button>
        </form>
      </Card>

      {session.role === "worker" ? (
        <Link
          href="/payments"
          className="flex items-center justify-between rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-4 py-3 text-sm font-medium"
        >
          <span>Payments & disputes</span>
          <span>→</span>
        </Link>
      ) : null}

      <Button variant="secondary" fullWidth onClick={handleSignOut}>
        Sign out
      </Button>
    </AppShell>
  );
}
