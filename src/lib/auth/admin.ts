/**
 * Single source of truth for platform admin allowlist.
 * Override only via server-side ADMIN_ALLOWED_EMAIL env var if ever needed.
 */
export function getAllowedAdminEmail(): string {
  return (process.env.ADMIN_ALLOWED_EMAIL?.trim() || "creworadmin@gmail.com").toLowerCase();
}

export function isAllowedAdminEmail(
  email: string | null | undefined,
  emailConfirmedAt?: string | null
): boolean {
  if (!email) return false;
  if (emailConfirmedAt === null) return false;
  return email.trim().toLowerCase() === getAllowedAdminEmail();
}
