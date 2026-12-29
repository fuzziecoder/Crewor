import { z } from "zod";

/**
 * Checks whether a YYYY-MM-DD date of birth represents someone who is at least 18 years old today (UTC).
 */
export function isAtLeast18(dob: string, referenceDate: Date = new Date()): boolean {
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!parsed) return false;
  const year = Number(parsed[1]);
  const month = Number(parsed[2]);
  const day = Number(parsed[3]);
  const birthDate = new Date(Date.UTC(year, month - 1, day));
  if (
    birthDate.getUTCFullYear() !== year ||
    birthDate.getUTCMonth() !== month - 1 ||
    birthDate.getUTCDate() !== day
  ) {
    return false;
  }

  let age = referenceDate.getUTCFullYear() - year;
  const monthDiff = referenceDate.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getUTCDate() < day)) {
    age -= 1;
  }
  return age >= 18;
}

/**
 * Rejects strings that appear to contain an Indian Aadhaar number (12 digits grouped as 4-4-4 or continuous).
 * Crewor strictly forbids collecting or storing Aadhaar numbers.
 */
export function containsAadhaarLikeNumber(value: string): boolean {
  const compact = /\b\d{12}\b/;
  const grouped = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/;
  return compact.test(value) || grouped.test(value);
}

export const profileOnboardingSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(80)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .refine((v) => isAtLeast18(v), "You must be 18 or older to use Crewor"),
  city: z.string().trim().min(2, "City is required").max(60),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
});

export const organisationOnboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Agency name must be at least 2 characters")
    .max(120)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
  city: z.string().trim().min(2, "City is required").max(60),
});
