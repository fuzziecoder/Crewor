"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { CitySelect } from "@/components/ui/city-select";

function OnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;

  const [step, setStep] = useState<"role" | "details">("role");
  const [role, setRole] = useState<"worker" | "agency">("worker");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("2002-04-15");
  const [city, setCity] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgCity, setOrgCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          name,
          dob,
          city,
          orgName: role === "agency" ? orgName : undefined,
          orgCity: role === "agency" ? orgCity : undefined,
          next: nextPath,
        }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error ?? "Check your details.");
        return;
      }
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-enter mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 pt-safe pb-safe">
      <div className="flex flex-col items-center gap-3 text-center">
        <Image src="/brand/crewor-wordmark-dark.svg" alt="crewor" width={156} height={32} priority />
        <h1 className="font-display text-2xl font-normal text-[var(--text-ink)]">
          {step === "role" ? "How will you use Crewor?" : "Quick setup"}
        </h1>
      </div>

      {step === "role" ? (
        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => {
              setRole("worker");
              setStep("details");
            }}
            className="surface-crewor-glass flex flex-col items-start gap-1 p-5 text-left transition hover:border-[var(--surface-obsidian)]"
          >
            <span className="font-display text-lg font-medium text-[var(--text-ink)]">
              Find work
            </span>
            <span className="text-xs text-[var(--text-ash)]">
              Browse verified shifts, apply in one tap, check in with QR.
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole("agency");
              setStep("details");
            }}
            className="surface-crewor-glass flex flex-col items-start gap-1 p-5 text-left transition hover:border-[var(--surface-obsidian)]"
          >
            <span className="font-display text-lg font-medium text-[var(--text-ink)]">
              Hire a crew
            </span>
            <span className="text-xs text-[var(--text-ash)]">
              Import WhatsApp posts, manage teams, track attendance & pay.
            </span>
          </button>
        </div>
      ) : (
        <Card variant="glass" className="p-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            {error ? <ErrorState message={error} /> : null}
            <Field label="Your name">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className={inputClassName}
              />
            </Field>
            <Field label="Date of birth" hint="18+ only">
              <input
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className={inputClassName}
              />
            </Field>
            <Field label="City">
              <CitySelect
                required
                value={city}
                onChange={setCity}
                placeholder="Search or select city"
                ariaLabel="City"
              />
            </Field>

            {role === "agency" ? (
              <>
                <Field label="Organisation name">
                  <input
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Kaveri Events"
                    className={inputClassName}
                  />
                </Field>
                <Field label="Organisation city">
                  <CitySelect
                    required
                    value={orgCity}
                    onChange={setOrgCity}
                    placeholder="Search or select organisation city"
                    ariaLabel="Organisation city"
                  />
                </Field>
              </>
            ) : null}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setError(null);
                  setStep("role");
                }}
              >
                Back
              </Button>
              <Button type="submit" fullWidth disabled={loading}>
                {loading ? "Saving..." : "Continue"}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh" />}>
      <OnboardingForm />
    </Suspense>
  );
}
