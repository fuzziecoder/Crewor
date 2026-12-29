import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { extractClientIp, getSiteUrl } from "@/lib/auth/redirects";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";
import { forgotPasswordSchema } from "@/lib/validation/auth";

const GENERIC_SUCCESS =
  "If an account exists for that email, we've sent a password reset link. Check your inbox and spam folder.";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const allowed = await checkAuthRateLimit({
      action: "forgot",
      identifier: ip,
      windowSeconds: 60,
      maxAttempts: 6,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." },
        { status: 400 }
      );
    }

    const siteUrl = getSiteUrl(request);
    const expectedHostname = (() => {
      try {
        return new URL(siteUrl).hostname;
      } catch {
        return undefined;
      }
    })();

    const turnstile = await verifyTurnstileToken({
      token: parsed.data.turnstileToken,
      remoteIp: ip,
      expectedAction: "forgot_password",
      expectedHostname,
    });
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 });
    }

    const supabase = await createClient();
    const redirectTo = new URL("/auth/callback?next=/reset-password", siteUrl).toString();

    // Always return the same generic response regardless of whether the email exists (prevents account enumeration).
    await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });

    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS });
  } catch {
    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS });
  }
}
