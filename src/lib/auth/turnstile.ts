export interface TurnstileVerificationResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

interface CloudflareSiteverifyResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
}

/**
 * Server-side Cloudflare Turnstile token verification.
 * Never trusts frontend-only checks. Fails closed in production if TURNSTILE_SECRET_KEY is missing.
 */
export async function verifyTurnstileToken({
  token,
  remoteIp,
  expectedAction,
  expectedHostname,
}: {
  token: string | undefined;
  remoteIp?: string;
  expectedAction?: string | string[];
  expectedHostname?: string;
}): Promise<TurnstileVerificationResult> {
  if (typeof window !== "undefined") {
    throw new Error("verifyTurnstileToken() must only run on the server.");
  }

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        error: "Bot verification is temporarily unavailable. Please try again later.",
      };
    }
    // Local development convenience before Cloudflare Turnstile keys are added.
    return { ok: true, skipped: true };
  }

  if (!token || token.trim().length === 0) {
    return { ok: false, error: "Please complete the verification check." };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token.trim());
    if (remoteIp && remoteIp !== "unknown") {
      form.set("remoteip", remoteIp);
    }

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, error: "Verification service is unavailable. Please try again." };
    }

    const data = (await res.json()) as CloudflareSiteverifyResponse;

    if (!data.success) {
      const codes = data["error-codes"] ?? [];
      if (codes.includes("timeout-or-duplicate")) {
        return { ok: false, error: "Verification expired. Please try again." };
      }
      return { ok: false, error: "Verification failed. Please retry the check." };
    }

    if (expectedAction && data.action) {
      const allowedActions = Array.isArray(expectedAction)
        ? expectedAction
        : [expectedAction];
      if (!allowedActions.includes(data.action)) {
        return { ok: false, error: "Verification action mismatch. Please refresh and try again." };
      }
    }

    if (
      expectedHostname &&
      data.hostname &&
      data.hostname.toLowerCase() !== expectedHostname.toLowerCase()
    ) {
      return { ok: false, error: "Verification hostname mismatch." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reach verification service. Please try again." };
  }
}
