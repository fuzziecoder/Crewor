"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      setTurnstileReset((n) => n + 1);
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to send reset link right now.");
        return;
      }
      setSuccess(
        data.message ??
          "If an account exists for that email, we've sent a password reset link."
      );
      setEmail("");
    } catch {
      setTurnstileReset((n) => n + 1);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      heading="Reset your access"
      subheading="We'll email you a secure, expiring link to choose a new password."
      activeStepDefault={1}
    >
      <div className="space-y-5">
        <div className="space-y-1 text-center">
          <h2 className="font-display text-3xl font-medium tracking-tight text-[var(--text-ink)]">
            Forgot password
          </h2>
          <p className="text-xs text-[var(--text-ash)]">
            Enter the email address linked to your Crewor account.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-[12px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
          >
            {error}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="rounded-[12px] border border-[var(--accent-mint)]/40 bg-[var(--accent-volt-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-ink)]"
          >
            {success}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[var(--text-ink)]">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-[12px] border border-transparent bg-[var(--surface-canvas)] px-3.5 py-3 text-sm text-[var(--text-ink)] placeholder:text-[var(--text-ash)]/70 focus:border-[var(--surface-obsidian)] focus:bg-[var(--surface-paper)] focus:outline-none"
            />
          </div>

          <TurnstileWidget
            action="forgot_password"
            resetSignal={turnstileReset}
            onToken={handleToken}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[14px] bg-[var(--surface-obsidian)] px-4 py-3.5 text-sm font-medium text-[var(--text-on-dark)] transition hover:bg-[var(--surface-obsidian-soft)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending link..." : "Send reset link"}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-ash)]">
          Remembered your password?{" "}
          <Link
            href="/signin"
            className="font-semibold text-[var(--text-ink)] underline decoration-[var(--accent-mint)] decoration-2 underline-offset-4"
          >
            Back to log in
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
