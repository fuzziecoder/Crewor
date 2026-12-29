"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { organisationOnboardingSchema } from "@/lib/validation/auth";

export default function AgencyOnboardingPage() {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = organisationOnboardingSchema.safeParse({ name, city });
    if (!res.success) {
      setError(res.error.issues[0]?.message ?? "Invalid agency details.");
      return;
    }
    setError(null);
    setSubmitted(true);
  }

  return (
    <AppShell
      title="Agency onboarding"
      subtitle="New agencies start as pending and require manual admin verification before publishing."
      showBottomNav={false}
    >
      {error ? <ErrorState message={error} /> : null}
      {submitted ? (
        <Card variant="glass" className="space-y-2">
          <Badge tone="lime">Pending verification</Badge>
          <p className="text-sm font-medium">{name} submitted for review.</p>
          <p className="text-xs text-[var(--text-ash)]">
            Postgres RLS blocks publishing until a platform admin sets status to <code>verified</code>.
          </p>
        </Card>
      ) : (
        <Card variant="paper">
          <form onSubmit={handleSubmit} className="space-y-3">
            <Field label="Agency name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kaveri Events & Crew"
                className={inputClassName}
                required
              />
            </Field>
            <Field label="Primary city">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Chennai"
                className={inputClassName}
                required
              />
            </Field>
            <Button type="submit" fullWidth>
              Submit for verification
            </Button>
          </form>
        </Card>
      )}
    </AppShell>
  );
}
