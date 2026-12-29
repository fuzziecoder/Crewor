"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Card, ErrorState, Field, inputClassName } from "@/components/ui/primitives";
import { CitySelect } from "@/components/ui/city-select";

export function OnboardingClient({
  initialName = "",
  initialCity = "",
  initialDob = "",
  initialRole = "worker",
}: {
  initialName?: string;
  initialCity?: string;
  initialDob?: string;
  initialRole?: "worker" | "agency";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;

  const [role, setRole] = useState<"worker" | "agency">(initialRole);
  const [name, setName] = useState(initialName);
  const [dob, setDob] = useState(initialDob);
  const [city, setCity] = useState(initialCity);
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
          dob: role === "worker" ? dob : undefined,
          city: role === "agency" ? orgCity : city,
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
    <main className="bg-crewor-app app-enter mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-5 pt-safe pb-safe">
      <div className="flex flex-col items-center gap-2 text-center">
        <Image src="/brand/crewor-wordmark-dark.svg" alt="crewor" width={152} height={31} priority />
        <h1 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
          One quick step
        </h1>
        <p className="text-xs text-[var(--text-ash)]">
          {role === "worker"
            ? "Confirm your age (18+) and city to finish setting up."
            : "Add your agency name and city to get started."}
        </p>
      </div>

      <Card variant="paper" className="p-5">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error ? <ErrorState message={error} /> : null}

          <div
            role="radiogroup"
            aria-label="Account type"
            className="grid grid-cols-2 gap-1.5 rounded-[14px] bg-[var(--surface-canvas)] p-1"
          >
            {(
              [
                { value: "worker", label: "Find work" },
                { value: "agency", label: "Hire a crew" },
              ] as const
            ).map((option) => {
              const active = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setRole(option.value)}
                  className={`rounded-[10px] py-2 text-xs font-medium transition ${
                    active
                      ? "bg-[var(--surface-obsidian)] text-[var(--text-on-dark)]"
                      : "text-[var(--text-ash)] hover:text-[var(--text-ink)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <Field label="Your name">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className={inputClassName}
            />
          </Field>

          {role === "worker" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  placeholder="Select city"
                  ariaLabel="City"
                />
              </Field>
            </div>
          ) : (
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
                  placeholder="Select city"
                  ariaLabel="Organisation city"
                />
              </Field>
            </>
          )}

          <Button type="submit" fullWidth disabled={loading} className="mt-1 py-3">
            {loading ? "Saving..." : "Finish & enter Crewor"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
