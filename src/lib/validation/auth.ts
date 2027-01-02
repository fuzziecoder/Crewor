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
 * Allows Indian phone numbers prefixed with country code 91 (e.g. +919876543210 / 919876543210).
 */
export function containsAadhaarLikeNumber(value: string): boolean {
  // Strip Indian phone numbers explicitly prefixed with +91 or 91 before checking
  const withoutPhones = value.replace(/(?:\+?91[\s-]?)[6-9]\d{9}\b/g, (match) => {
    const digits = match.replace(/\D/g, "");
    return digits.length === 12 && digits.startsWith("91") ? " " : match;
  });
  const compact = /\b\d{12}\b/;
  const grouped = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/;
  return compact.test(withoutPhones) || grouped.test(withoutPhones);
}

export function normalizeIndianPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return null;
}

export const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters")
  .max(64, "Password must be 64 characters or fewer")
  .refine((v) => /[A-Z]/.test(v), "Include at least one uppercase letter")
  .refine((v) => /[a-z]/.test(v), "Include at least one lowercase letter")
  .refine((v) => /\d/.test(v), "Include at least one number")
  .refine((v) => /[^A-Za-z0-9]/.test(v), "Include at least one symbol");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254, "Email address is too long");

export const signUpSchema = z
  .object({
    role: z.enum(["worker", "agency"]).default("worker"),
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name is too long")
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    email: emailSchema,
    dob: z.string().trim().optional().default(""),
    city: z.string().trim().max(60).optional().default(""),
    phone: z
      .string()
      .trim()
      .max(20)
      .refine(
        (v) => normalizeIndianPhone(v) !== null,
        "Enter a valid 10-digit Indian mobile number"
      ),
    orgName: z
      .string()
      .trim()
      .max(120)
      .optional()
      .default("")
      .refine((v) => v === "" || !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    orgCity: z.string().trim().max(60).optional().default(""),
    password: passwordSchema,
    confirmPassword: z.string(),
    turnstileToken: z.string().optional(),
    next: z.string().optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine(
    (v) =>
      v.role !== "worker" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(v.dob) && isAtLeast18(v.dob)),
    {
      message: "You must be 18 or older to use Crewor",
      path: ["dob"],
    }
  )
  .refine(
    (v) => v.role !== "worker" || v.city.length >= 2,
    {
      message: "Select your city",
      path: ["city"],
    }
  )
  .refine(
    (v) => v.role !== "agency" || (v.orgName.length >= 2 && v.orgCity.length >= 2),
    {
      message: "Enter your organisation name and city to hire a crew",
      path: ["orgName"],
    }
  );

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
  rememberMe: z.boolean().optional().default(true),
  turnstileToken: z.string().optional(),
  next: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
  turnstileToken: z.string().optional(),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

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
