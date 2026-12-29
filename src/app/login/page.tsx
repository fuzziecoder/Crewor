"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button, Card, ErrorState, inputClassName } from "@/components/ui/primitives";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;

  const [mode, setMode] = useState<"buttons" | "email" | "signup">("buttons");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: "google" | "email" | "signup") {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          email: provider === "google" ? "crew.google@crewor.in" : email.trim(),
          next: nextPath,
        }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok || !data.redirectTo) {
        setError(data.error ?? "Unable to continue.");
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
    <main className="app-enter mx-auto flex min-h-dvh w-full max-w-md flex-col justify-between px-5 pt-safe pb-safe">
      <div />

      <div className="flex flex-col items-center gap-8">
        <Image
          src="/brand/crewor-wordmark-dark.svg"
          alt="crewor"
          width={196}
          height={40}
          priority
        />

        <Card variant="glass" className="w-full space-y-3 p-5">
          {error ? <ErrorState message={error} /> : null}

          {mode === "buttons" ? (
            <>
              <Button
                fullWidth
                disabled={loading}
                onClick={() => signIn("google")}
                className="py-3"
              >
                Continue with Google
              </Button>
              <Button
                fullWidth
                variant="secondary"
                disabled={loading}
                onClick={() => setMode("email")}
                className="py-3"
              >
                Continue with email
              </Button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="w-full pt-1 text-center text-xs font-medium text-[var(--text-ink)] underline underline-offset-4"
              >
                New here? Create account
              </button>
            </>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                signIn(mode === "signup" ? "signup" : "email");
              }}
            >
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email address"
                className={inputClassName}
              />
              <Button type="submit" fullWidth disabled={loading} className="py-3">
                {loading
                  ? "Sending link..."
                  : mode === "signup"
                  ? "Create account"
                  : "Send magic link"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("buttons");
                }}
                className="w-full pt-1 text-center text-xs text-[var(--text-ash)]"
              >
                Back
              </button>
            </form>
          )}
        </Card>
      </div>

      <p className="pb-4 text-center text-xs text-[var(--text-ash)]">
        18+ only. Free to apply.
      </p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center">
          <Image src="/brand/crewor-wordmark-dark.svg" alt="crewor" width={180} height={36} priority />
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
