import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Serverless-safe rate limiter backed by Postgres (public.check_auth_rate_limit).
 * Requires no Redis or separate backend server.
 */
export async function checkAuthRateLimit({
  action,
  identifier,
  windowSeconds = 60,
  maxAttempts = 10,
}: {
  action: "signin" | "signup" | "forgot" | "oauth" | "reset";
  identifier: string;
  windowSeconds?: number;
  maxAttempts?: number;
}): Promise<boolean> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return true;
  }

  try {
    const admin = createAdminClient();
    const safeId = identifier.toLowerCase().replace(/[^a-z0-9.:@_-]/g, "").slice(0, 80);
    const { data, error } = await admin.rpc("check_auth_rate_limit", {
      p_key: `${action}:${safeId}`,
      p_window_seconds: windowSeconds,
      p_max_attempts: maxAttempts,
    });

    if (error) {
      // Allow requests before the auth migration has been executed locally
      if (error.code === "42883" || error.code === "PGRST202") {
        return true;
      }
      return true;
    }

    return data !== false;
  } catch {
    return true;
  }
}
