import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { extractClientIp, getSiteUrl, sanitizeNextPath } from "@/lib/auth/redirects";
import { verifyTurnstileToken } from "@/lib/auth/turnstile";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const allowed = await checkAuthRateLimit({
      action: "oauth",
      identifier: ip,
      windowSeconds: 60,
      maxAttempts: 12,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      turnstileToken?: string;
      next?: string;
    };

    const siteUrl = getSiteUrl(request);
    const expectedHostname = (() => {
      try {
        return new URL(siteUrl).hostname;
      } catch {
        return undefined;
      }
    })();

    const turnstile = await verifyTurnstileToken({
      token: body.turnstileToken,
      remoteIp: ip,
      expectedAction: ["signin", "signup", "google_oauth"],
      expectedHostname,
    });
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 });
    }

    const supabase = await createClient();
    const safeNext = sanitizeNextPath(body.next);
    const callbackUrl = new URL("/auth/callback", siteUrl);
    if (safeNext) {
      callbackUrl.searchParams.set("next", safeNext);
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
      },
    });

    if (error || !data.url) {
      return NextResponse.json(
        {
          error:
            "Google sign-in is not enabled yet in Supabase. Configure Google OAuth in your Supabase dashboard to activate it.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({ ok: true, url: data.url });
  } catch {
    return NextResponse.json(
      { error: "Could not start Google sign-in right now." },
      { status: 500 }
    );
  }
}
