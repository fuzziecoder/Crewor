"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const rules = useMemo(
    () => ({
      lengthOk: password.length >= 6 && password.length <= 64,
      upperOk: /[A-Z]/.test(password),
      lowerOk: /[a-z]/.test(password),
      numberOk: /\d/.test(password),
      symbolOk: /[^A-Za-z0-9]/.test(password),
    }),
    [password]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Your reset link may have expired. Request a new one.");
        return;
      }
      setSuccess(data.message ?? "Password updated successfully.");
      setTimeout(() => {
        router.replace(data.redirectTo ?? "/signin?message=password_updated");
      }, 900);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell
      heading="Choose a new password"
      subheading="Use a strong, unique password you don't reuse anywhere else."
      activeStepDefault={1}
    >
      <div className="space-y-5">
        <div className="space-y-1 text-center">
          <h2 className="font-display text-3xl font-medium tracking-tight text-[var(--text-ink)]">
            New password
          </h2>
          <p className="text-xs text-[var(--text-ash)]">
            Save a new password for your Crewor account.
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
            className="rounded-[12px] border border-[var(--accent-mint)]/40 bg-[var(--accent-volt-soft)] px-3.5 py-2.5 text-xs text-[var(--text-ink)]"
          >
            {success}
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label
              htmlFor="reset-password"
              className="block text-xs font-medium text-[var(--text-ink)]"
            >
              New password
            </label>
            <div className="relative flex items-center">
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-[12px] border border-transparent bg-[var(--surface-canvas)] px-3.5 py-3 pr-16 text-sm text-[var(--text-ink)] focus:border-[var(--surface-obsidian)] focus:bg-[var(--surface-paper)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 text-xs font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <p className="pt-0.5 text-[11px] leading-relaxed text-[var(--text-ash)]">
              <span className={rules.lengthOk ? "font-medium text-[#15803d]" : undefined}>
                6–64 chars
              </span>
              ,{" "}
              <span className={rules.upperOk ? "font-medium text-[#15803d]" : undefined}>
                uppercase
              </span>
              ,{" "}
              <span className={rules.lowerOk ? "font-medium text-[#15803d]" : undefined}>
                lowercase
              </span>
              ,{" "}
              <span className={rules.numberOk ? "font-medium text-[#15803d]" : undefined}>
                number
              </span>
              ,{" "}
              <span className={rules.symbolOk ? "font-medium text-[#15803d]" : undefined}>
                symbol
              </span>
              .
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm"
              className="block text-xs font-medium text-[var(--text-ink)]"
            >
              Confirm new password
            </label>
            <input
              id="reset-confirm"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-[12px] border border-transparent bg-[var(--surface-canvas)] px-3.5 py-3 text-sm text-[var(--text-ink)] focus:border-[var(--surface-obsidian)] focus:bg-[var(--surface-paper)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-[14px] bg-[var(--surface-obsidian)] px-4 py-3.5 text-sm font-medium text-[var(--text-on-dark)] transition hover:bg-[var(--surface-obsidian-soft)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Updating password..." : "Update password"}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-ash)]">
          Need a fresh link?{" "}
          <Link
            href="/forgot-password"
            className="font-semibold text-[var(--text-ink)] underline decoration-[var(--accent-mint)] decoration-2 underline-offset-4"
          >
            Request reset email
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
