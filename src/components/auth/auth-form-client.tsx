"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { CitySelect } from "@/components/ui/city-select";

type AuthMode = "signin" | "signup";

const ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: "Google sign-in was cancelled. You can try again anytime.",
  oauth_failed: "Google sign-in could not be completed. Please try again.",
  callback_failed: "Sign-in verification failed. Please try again.",
  verification_expired: "Your email verification link expired. Sign up or request a new link.",
  recovery_expired: "Your password reset link expired. Please request a fresh reset email.",
  account_disabled: "This account has been deactivated. Contact support for assistance.",
  session_failed: "Could not start your session. Please sign in again.",
  missing_code: "Invalid authentication link. Please try signing in again.",
};

const MESSAGE_TEXT: Record<string, string> = {
  password_updated: "Your password has been updated. Sign in with your new password.",
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

function EyeIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6.5 0-10-7-10-7a19.77 19.77 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c6.5 0 10 7 10 7a19.77 19.77 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

function IndiaFlagBadge() {
  return (
    <span
      className="inline-flex h-4 w-5 shrink-0 flex-col overflow-hidden rounded-[3px] border border-black/10"
      aria-hidden="true"
    >
      <span className="h-1/3 w-full bg-[#FF9933]" />
      <span className="flex h-1/3 w-full items-center justify-center bg-white">
        <span className="h-1 w-1 rounded-full bg-[#000080]" />
      </span>
      <span className="h-1/3 w-full bg-[#138808]" />
    </span>
  );
}

function fieldClassName(extra = "") {
  return `w-full rounded-[11px] border border-transparent bg-[var(--surface-canvas)] px-3 py-2 text-[13px] text-[var(--text-ink)] placeholder:text-[var(--text-ash)]/70 transition focus:border-[var(--surface-obsidian)] focus:bg-[var(--surface-paper)] focus:outline-none ${extra}`;
}

export function AuthFormClient({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;
  const queryError = searchParams.get("error");
  const queryMessage = searchParams.get("message");

  const [role, setRole] = useState<"worker" | "agency">("worker");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgCity, setOrgCity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    queryError ? ERROR_MESSAGES[queryError] ?? "Unable to complete sign-in." : null
  );
  const [success, setSuccess] = useState<string | null>(
    queryMessage ? MESSAGE_TEXT[queryMessage] ?? null : null
  );

  const handleToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const passwordRules = useMemo(() => {
    return {
      lengthOk: password.length >= 6 && password.length <= 64,
      upperOk: /[A-Z]/.test(password),
      lowerOk: /[a-z]/.test(password),
      numberOk: /\d/.test(password),
      symbolOk: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const phoneDigits = phone.replace(/\D/g, "");
  const phoneReady = phoneDigits.length === 10;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/signin";
      const payload =
        mode === "signup"
          ? {
              role,
              fullName,
              email,
              dob: role === "worker" ? dob : "",
              city: role === "agency" ? orgCity : city,
              phone,
              orgName: role === "agency" ? orgName : "",
              orgCity: role === "agency" ? orgCity : "",
              password,
              confirmPassword,
              turnstileToken,
              next: nextPath,
            }
          : { email, password, rememberMe, turnstileToken, next: nextPath };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        redirectTo?: string;
        requiresEmailVerification?: boolean;
      };

      setTurnstileReset((n) => n + 1);

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Unable to continue. Please check your details.");
        return;
      }

      if (data.requiresEmailVerification) {
        setSuccess(data.message ?? "Check your email to verify your account before signing in.");
        setPassword("");
        setConfirmPassword("");
        return;
      }

      if (data.redirectTo) {
        router.replace(data.redirectTo);
        router.refresh();
      }
    } catch {
      setTurnstileReset((n) => n + 1);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleAuth() {
    setError(null);
    setSuccess(null);
    setGoogleLoading(true);
    try {
      const res = await fetch("/api/auth/oauth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ turnstileToken, next: nextPath }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      setTurnstileReset((n) => n + 1);

      if (!res.ok || !data.url) {
        setError(
          data.error ??
            "Google sign-in is not enabled yet. Use email sign-in for now."
        );
        return;
      }
      window.location.assign(data.url);
    } catch {
      setTurnstileReset((n) => n + 1);
      setError("Could not reach Google sign-in. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  }

  const nextQuery = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";

  const isAgencySignup = mode === "signup" && role === "agency";

  const panelCopy = isAgencySignup
    ? {
        badgePrimary: "For Agencies",
        badgeSecondary: "Verified staffing",
        heading: "Build your Crew",
        subheading: "Post events, shortlist fast, and manage your team in one place.",
        steps: [
          {
            number: 1,
            title: "Register your agency",
            detail: "Create your agency account and owner login.",
          },
          {
            number: 2,
            title: "Get verified & post shifts",
            detail: "Verify your organisation and publish events.",
          },
          {
            number: 3,
            title: "Manage teams & attendance",
            detail: "Assign leaders, scan QR passes, and track pay.",
          },
        ],
      }
    : {
        badgePrimary: "Join the Crew",
        badgeSecondary: "Free to apply",
        heading: mode === "signup" ? "Start your Journey" : "Welcome back",
        subheading:
          mode === "signup"
            ? "One quick form and you're straight into verified events."
            : "Sign in to manage shifts, offers, and event chats.",
        steps: undefined,
      };

  return (
    <AuthSplitShell
      badgePrimary={panelCopy.badgePrimary}
      badgeSecondary={panelCopy.badgeSecondary}
      heading={panelCopy.heading}
      subheading={panelCopy.subheading}
      steps={panelCopy.steps}
      activeStepDefault={1}
    >
      <div className="space-y-2.5">
        <div className="text-center">
          <h2 className="font-display text-2xl font-medium tracking-tight text-[var(--text-ink)]">
            {mode === "signup" ? "Join Us" : "Log in"}
          </h2>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-[12px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-900"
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

        <form className="space-y-2" onSubmit={handleSubmit} noValidate>
          {mode === "signup" ? (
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
          ) : null}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-[11px] font-medium text-[var(--text-ink)]">
              Email address
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={fieldClassName()}
            />
          </div>

          {mode === "signup" ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="auth-fullname"
                    className="block text-[11px] font-medium text-[var(--text-ink)]"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className={fieldClassName()}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="auth-phone"
                    className="block text-[11px] font-medium text-[var(--text-ink)]"
                  >
                    Phone number
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 flex items-center gap-1.5 text-xs font-medium text-[var(--text-ink)]">
                      <IndiaFlagBadge />
                      <span>+91</span>
                    </span>
                    <input
                      id="auth-phone"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={12}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className={fieldClassName("pr-8 pl-[72px]")}
                    />
                    {phoneReady ? (
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#22C55E"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-label="Valid 10-digit number"
                        className="pointer-events-none absolute right-2.5"
                      >
                        <path d="m5 13 4 4L19 7" />
                      </svg>
                    ) : null}
                  </div>
                </div>
              </div>

              {role === "worker" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-dob"
                      className="block text-[11px] font-medium text-[var(--text-ink)]"
                    >
                      Date of birth <span className="font-normal text-[var(--text-ash)]">(18+)</span>
                    </label>
                    <input
                      id="auth-dob"
                      name="dob"
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className={fieldClassName()}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--text-ink)]">City</span>
                    <CitySelect
                      required
                      value={city}
                      onChange={setCity}
                      placeholder="Select city"
                      ariaLabel="City"
                      inputClassNameOverride={fieldClassName()}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-org-name"
                      className="block text-[11px] font-medium text-[var(--text-ink)]"
                    >
                      Agency name
                    </label>
                    <input
                      id="auth-org-name"
                      name="orgName"
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Kaveri Events"
                      className={fieldClassName()}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--text-ink)]">
                      Agency city
                    </span>
                    <CitySelect
                      required
                      value={orgCity}
                      onChange={setOrgCity}
                      placeholder="Select city"
                      ariaLabel="Organisation city"
                      inputClassNameOverride={fieldClassName()}
                    />
                  </div>
                </div>
              )}
            </>
          ) : null}

          <div className={mode === "signup" ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2" : "space-y-1"}>
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-[11px] font-medium text-[var(--text-ink)]"
                >
                  Password
                </label>
                {mode === "signin" ? (
                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-medium text-[var(--text-ash)] hover:text-[var(--text-ink)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                ) : null}
              </div>

              <div className="relative flex items-center">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={fieldClassName("pr-9")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-ash)] transition hover:text-[var(--text-ink)]"
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {mode === "signup" ? (
              <div className="space-y-1">
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[11px] font-medium text-[var(--text-ink)]"
                >
                  Confirm password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter"
                    className={fieldClassName("pr-9")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                    className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-ash)] transition hover:text-[var(--text-ink)]"
                  >
                    <EyeIcon visible={showConfirm} />
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {mode === "signup" ? (
            <p className="text-[10px] leading-tight text-[var(--text-ash)]">
              <span className={password.length > 0 && passwordRules.lengthOk ? "font-medium text-[#15803d]" : undefined}>
                6–64 chars
              </span>
              ,{" "}
              <span className={passwordRules.upperOk ? "font-medium text-[#15803d]" : undefined}>
                uppercase
              </span>
              ,{" "}
              <span className={passwordRules.lowerOk ? "font-medium text-[#15803d]" : undefined}>
                lowercase
              </span>
              ,{" "}
              <span className={passwordRules.numberOk ? "font-medium text-[#15803d]" : undefined}>
                number
              </span>
              ,{" "}
              <span className={passwordRules.symbolOk ? "font-medium text-[#15803d]" : undefined}>
                symbol
              </span>
              .
            </p>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-ash)]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-hairline)] accent-[var(--surface-obsidian)]"
              />
              <span>Keep me signed in on this device</span>
            </label>
          )}

          <TurnstileWidget
            action={mode}
            resetSignal={turnstileReset}
            onToken={handleToken}
          />

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full rounded-[12px] bg-[var(--surface-obsidian)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-dark)] transition hover:bg-[var(--surface-obsidian-soft)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? mode === "signup"
                ? "Creating account..."
                : "Signing in..."
              : mode === "signup"
              ? "Create account"
              : "Log in"}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-ash)]">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <Link
                href={`/signin${nextQuery}`}
                className="font-semibold text-[var(--text-ink)] underline decoration-[var(--accent-mint)] decoration-2 underline-offset-4 hover:opacity-80"
              >
                Log in
              </Link>
            </>
          ) : (
            <>
              Don&apos;t have an account?{" "}
              <Link
                href={`/signup${nextQuery}`}
                className="font-semibold text-[var(--text-ink)] underline decoration-[var(--accent-mint)] decoration-2 underline-offset-4 hover:opacity-80"
              >
                Join us
              </Link>
            </>
          )}
        </p>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[var(--border-hairline)]" />
          <span className="text-[11px] text-[var(--text-ash)]">Or</span>
          <span className="h-px flex-1 bg-[var(--border-hairline)]" />
        </div>

        <button
          type="button"
          disabled={loading || googleLoading}
          onClick={handleGoogleAuth}
          className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-4 py-2 text-[13px] font-medium text-[var(--text-ink)] transition hover:border-[var(--surface-obsidian)]/30 hover:bg-[var(--surface-canvas)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <GoogleIcon />
          <span>
            {googleLoading
              ? "Connecting to Google..."
              : mode === "signup"
              ? "Sign up with Google"
              : "Continue with Google"}
          </span>
        </button>

        <p className="px-2 text-center text-[11px] leading-relaxed text-[var(--text-ash)]">
          {mode === "signup"
            ? role === "agency"
              ? "Verified agencies only. Phone stays hidden until worker agrees."
              : "18+ only. Free to apply. Phone stays hidden until you accept."
            : "Workers never pay to apply. No Aadhaar collected."}
        </p>
      </div>
    </AuthSplitShell>
  );
}
