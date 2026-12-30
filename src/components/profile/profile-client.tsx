"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { containsAadhaarLikeNumber, profileOnboardingSchema } from "@/lib/validation/auth";
import type { AppSession } from "@/lib/auth/session";

export function ProfileClient({ session }: { session: AppSession }) {
  const router = useRouter();
  const isWorker = session.role === "worker";
  const [displayName, setDisplayName] = useState(session.name ?? "");
  const [dob, setDob] = useState(session.dob ?? "");
  const [city, setCity] = useState(session.city ?? "");
  const [phoneConsent, setPhoneConsent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    if (isWorker) {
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
    } else {
      const cleanName = displayName.trim();
      const cleanCity = city.trim();
      if (cleanName.length < 2 || containsAadhaarLikeNumber(cleanName)) {
        setError("Enter a valid name (Aadhaar numbers are not allowed).");
        return;
      }
      if (cleanCity.length < 2) {
        setError("City is required.");
        return;
      }
    }
    setError(null);
    setSaved(true);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/signin");
    router.refresh();
  }

  return (
    <AppShell role={session.role} title={session.name || "Profile"} subtitle={session.city || session.role}>
      {/* Verified Attendance Stats */}
      <div className="grid grid-cols-3 gap-2">
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">5</p>
          <p className="text-[11px] text-[var(--text-ash)]">Attended</p>
        </Card>
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">34h</p>
          <p className="text-[11px] text-[var(--text-ash)]">Verified hrs</p>
        </Card>
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">Lv 2</p>
          <p className="text-[11px] text-[var(--text-ash)]">Reliable</p>
        </Card>
      </div>

      <Card variant="paper" className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium">Badges & certificates</p>
          <Badge tone="lime">Verified only</Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="neutral">First Shift</Badge>
          <Badge tone="neutral">On-Time x3</Badge>
          <Badge tone="mint">2 Certificates</Badge>
        </div>
      </Card>

      {session.role === "worker" ? (
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/schedule"
            className="flex items-center justify-center rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-3 text-xs font-medium"
          >
            My Shifts
          </Link>
          <Link
            href="/invite"
            className="flex items-center justify-center rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-3 py-3 text-xs font-medium"
          >
            Invite friends
          </Link>
        </div>
      ) : null}

      {error ? <ErrorState message={error} /> : null}
      {saved ? (
        <Card variant="paper" className="border-[var(--accent-mint)] bg-[var(--accent-mint-soft)] text-xs font-medium">
          Saved.
        </Card>
      ) : null}

      <Card variant="paper">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Name">
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClassName} />
          </Field>
          {isWorker ? (
            <Field label="Date of birth" hint="18+ only">
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputClassName} />
            </Field>
          ) : null}
          <Field label="City">
            <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClassName} />
          </Field>
          <label className="flex items-start gap-2.5 rounded-[12px] bg-[var(--surface-canvas)] p-3 text-xs">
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
