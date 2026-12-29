"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { profileOnboardingSchema } from "@/lib/validation/auth";

export default function ProfilePage() {
  const [displayName, setDisplayName] = useState("Meera Krishnan");
  const [dob, setDob] = useState("2002-04-15");
  const [city, setCity] = useState("Chennai");
  const [skills, setSkills] = useState("hospitality, registration, crowd");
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
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }
    setError(null);
    setSaved(true);
  }

  return (
    <AppShell title="My profile" subtitle="Sign up once, apply in one tap.">
      <div className="flex gap-2">
        <Badge tone="ink">18+ verified rule</Badge>
        <Badge tone="mint">No Aadhaar stored</Badge>
      </div>

      {error ? <ErrorState message={error} /> : null}
      {saved ? (
        <Card variant="glass" className="text-xs font-medium text-[var(--text-ink)]">
          Profile validated & saved.
        </Card>
      ) : null}

      <Card variant="paper">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Display name">
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="Date of birth" hint="Must be 18 or older.">
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="City">
            <input value={city} onChange={(e) => setCity(e.target.value)} className={inputClassName} />
          </Field>
          <Field label="Skills (comma separated)">
            <input value={skills} onChange={(e) => setSkills(e.target.value)} className={inputClassName} />
          </Field>
          <label className="flex items-start gap-2.5 rounded-[12px] bg-[var(--surface-bone)] p-3 text-xs">
            <input
              type="checkbox"
              checked={phoneConsent}
              onChange={(e) => setPhoneConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Share my phone number <strong>only</strong> with agencies after I am selected and accept the offer.
            </span>
          </label>
          <Button type="submit" fullWidth>
            Save profile
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}
