import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkAuthRateLimit } from "@/lib/auth/rate-limit";
import { extractClientIp } from "@/lib/auth/redirects";
import { resetPasswordSchema } from "@/lib/validation/auth";

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const allowed = await checkAuthRateLimit({
      action: "reset",
      identifier: ip,
      windowSeconds: 60,
      maxAttempts: 8,
    });
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please check your new password." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Your password reset link has expired or is invalid. Request a new one." },
        { status: 401 }
      );
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("same password") || msg.includes("different")) {
        return NextResponse.json(
          { error: "Please choose a new password that differs from your previous password." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Unable to update your password right now. Request a fresh reset link." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      redirectTo: "/signin?message=password_updated",
      message: "Password updated successfully. You can now sign in.",
    });
  } catch {
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 500 }
    );
  }
}
