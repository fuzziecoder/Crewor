import { z } from "zod";
import { containsAadhaarLikeNumber } from "./auth";

export function containsPanOrAadhaar(value: string): boolean {
  const panRegex = /\b[A-Z]{5}\d{4}[A-Z]\b/i;
  return containsAadhaarLikeNumber(value) || panRegex.test(value);
}

export const customFormFieldSchema = z.object({
  field_key: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .refine((v) => !/(aadhaar|aadhar|pan_card|pan_number)/i.test(v), "Aadhaar and PAN fields are strictly forbidden"),
  label: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .refine((v) => !/(aadhaar|aadhar|\bpan\b)/i.test(v), "Aadhaar and PAN fields are strictly forbidden"),
  reason: z.string().trim().max(240).optional(),
}).refine(
  (v) => !["gender", "height", "photo"].includes(v.field_key.toLowerCase()) || (v.reason?.trim().length ?? 0) >= 5,
  { message: "State a visible job-related reason for gender, height, or photo fields" }
);

export const eventCategorySchema = z.enum([
  "tech",
  "weddings",
  "catering",
  "corporate",
  "promotions",
  "concerts",
  "sports",
  "community",
]);

export const payTypeSchema = z.enum(["paid", "stipend", "unpaid", "benefit_only"]);

export const createEventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Event title must be at least 3 characters")
      .max(120)
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    category: eventCategorySchema,
    city: z.string().trim().min(2).max(60),
    venue_name: z.string().trim().min(2).max(120),
    map_url: z.string().url("Provide a valid Google Maps URL"),
    pay_type: payTypeSchema,
    pay_amount_inr: z.number().int().min(0).max(500000).nullable().optional(),
    headcount: z.number().int().min(1).max(2000),
    role_title: z.string().trim().min(2).max(80),
    dress_code: z.string().trim().max(120).optional(),
    apply_open_at: z.string().datetime().nullable().optional(),
    apply_close_at: z.string().datetime().nullable().optional(),
    description: z.string().trim().max(2000).default(""),
    is_volunteer: z.boolean().default(false),
    gender_requirement: z.string().trim().max(40).nullable().optional(),
    gender_requirement_reason: z.string().trim().max(240).nullable().optional(),
  })
  .refine(
    (v) => !v.gender_requirement || (v.gender_requirement_reason?.trim().length ?? 0) >= 5,
    {
      message: "State a clear reason when a role requires a specific gender",
      path: ["gender_requirement_reason"],
    }
  )
  .refine(
    (v) =>
      !v.apply_open_at ||
      !v.apply_close_at ||
      new Date(v.apply_close_at) > new Date(v.apply_open_at),
    {
      message: "Application close time must be after open time",
      path: ["apply_close_at"],
    }
  );

export const incidentReportSchema = z.object({
  event_id: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  description: z
    .string()
    .trim()
    .min(5)
    .max(2000)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
});

export const paymentDisputeSchema = z.object({
  payment_id: z.string().uuid(),
  dispute_note: z
    .string()
    .trim()
    .min(10, "Please describe the discrepancy clearly")
    .max(1000)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
});

export function isApplicationWindowOpen(
  openAt: string | null | undefined,
  closeAt: string | null | undefined,
  now: Date = new Date()
): boolean {
  if (openAt && now < new Date(openAt)) return false;
  if (closeAt && now > new Date(closeAt)) return false;
  return true;
}
