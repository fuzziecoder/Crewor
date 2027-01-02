import { NextResponse } from "next/server";
import { z } from "zod";
import { getSiteUrl } from "@/lib/auth/redirects";
import { sendEventPublishedAgencyEmail } from "@/lib/email/notifications";
import { createClient } from "@/lib/supabase/server";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";
import { eventCategorySchema, payTypeSchema } from "@/lib/validation/events";

import { BANNED_DOC_PATTERN } from "@/lib/forms/templates";

const formFieldPayloadSchema = z.object({
  fieldKey: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine((v) => !BANNED_DOC_PATTERN.test(v), "Aadhaar/PAN fields are not allowed"),
  label: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .refine((v) => !BANNED_DOC_PATTERN.test(v), "Aadhaar/PAN fields are not allowed"),
  fieldType: z.enum([
    "text",
    "textarea",
    "number",
    "select",
    "multiselect",
    "boolean",
    "date",
    "file",
    "photo",
    "phone",
  ]),
  required: z.boolean().default(false),
  description: z.string().trim().max(300).optional(),
  placeholder: z.string().trim().max(160).optional(),
  reason: z.string().trim().max(240).optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  maxFiles: z.number().int().min(1).max(5).optional(),
  displayOrder: z.number().int().min(0).max(200).optional(),
  isCustom: z.boolean().optional(),
});

const manualEventPayloadSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Event title must be at least 3 characters")
      .max(120)
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    category: eventCategorySchema,
    city: z.string().trim().min(2, "Select a city").max(60),
    venueName: z
      .string()
      .trim()
      .min(2, "Enter venue name")
      .max(120)
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    venueAddress: z
      .string()
      .trim()
      .max(240)
      .optional()
      .default("")
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    mapUrl: z
      .string()
      .trim()
      .url("Enter a valid Google Maps URL (https://...)")
      .refine((v) => v.startsWith("https://") || v.startsWith("http://"), "URL must start with https://"),
    payType: payTypeSchema,
    payAmountInr: z.number().int().min(0).max(500000).nullable().optional(),
    headcount: z.number().int().min(1, "Headcount must be at least 1").max(2000),
    maleHeadcount: z.number().int().min(0).max(2000).nullable().optional(),
    femaleHeadcount: z.number().int().min(0).max(2000).nullable().optional(),
    roleTitle: z
      .string()
      .trim()
      .min(2, "Enter role title")
      .max(80)
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    shiftDate: z.string().trim().optional().default(""),
    shiftStartTime: z.string().trim().optional().default(""),
    shiftEndTime: z.string().trim().optional().default(""),
    shifts: z
      .array(
        z.object({
          date: z.string().trim().min(1),
          startTime: z.string().trim().min(1),
          endTime: z.string().trim().min(1),
        })
      )
      .max(30)
      .optional()
      .default([]),
    dressCode: z.string().trim().max(120).optional().default(""),
    benefits: z.array(z.string().trim().min(1).max(60)).max(12).optional().default([]),
    formFields: z.array(formFieldPayloadSchema).max(40).optional().default([]),
    applyOpenAt: z.string().trim().optional().default(""),
    applyCloseAt: z.string().trim().optional().default(""),
    description: z
      .string()
      .trim()
      .max(2000)
      .optional()
      .default("")
      .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
    coverImageUrl: z
      .string()
      .trim()
      .refine(
        (v) =>
          v.startsWith("https://") ||
          v.startsWith("http://") ||
          v.startsWith("data:image/webp;base64,"),
        "Enter a valid image URL or uploaded WebP image"
      )
      .optional(),
    isVolunteer: z.boolean().optional().default(false),
    genderRequirement: z.string().trim().max(40).optional().default(""),
    genderRequirementReason: z.string().trim().max(240).optional().default(""),
    sourceWhatsappText: z.string().trim().max(4000).optional().default(""),
    publish: z.boolean().optional().default(false),
  })
  .refine(
    (v) =>
      (v.payType !== "paid" && v.payType !== "stipend") ||
      (typeof v.payAmountInr === "number" && v.payAmountInr > 0),
    {
      message: "Enter pay amount (INR) for paid or stipend roles.",
      path: ["payAmountInr"],
    }
  );

function parseIsoOrNull(raw: string): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = manualEventPayloadSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const fieldPath = issue?.path?.length ? ` (${issue.path.join(".")})` : "";
      return NextResponse.json(
        { error: `${issue?.message ?? "Please check your event details."}${fieldPath}` },
        { status: 400 }
      );
    }

    const { data: memberships } = await supabase
      .from("memberships")
      .select("org_id, role, organisations(id, status)")
      .eq("user_id", user.id)
      .limit(5);

    const allowedRoles = ["owner", "recruiter", "event_manager", "organiser"];
    const membership = memberships?.find((m) => allowedRoles.includes(String(m.role)));

    if (!membership) {
      return NextResponse.json(
        { error: "Only organiser accounts can create events." },
        { status: 403 }
      );
    }

    const rawOrg = membership.organisations as
      | { id: string; status: string }
      | Array<{ id: string; status: string }>
      | null
      | undefined;
    const org = Array.isArray(rawOrg) ? rawOrg[0] : rawOrg;

    const wantsPublish = parsed.data.publish;
    const isVerified = org?.status === "verified";
    const status: "draft" | "published" = wantsPublish && isVerified ? "published" : "draft";

    const applyOpenIso = parseIsoOrNull(parsed.data.applyOpenAt);
    const applyCloseIso = parseIsoOrNull(parsed.data.applyCloseAt);
    if (applyOpenIso && applyCloseIso && new Date(applyCloseIso) <= new Date(applyOpenIso)) {
      return NextResponse.json(
        { error: "Application close time must be after open time." },
        { status: 400 }
      );
    }

    // 1. Create venue (address is NOT NULL in public.venues)
    const { data: venue, error: venueErr } = await supabase
      .from("venues")
      .insert({
        org_id: membership.org_id,
        name: parsed.data.venueName,
        city: parsed.data.city,
        address: parsed.data.venueAddress || `${parsed.data.venueName}, ${parsed.data.city}`,
        map_url: parsed.data.mapUrl,
      })
      .select("id")
      .single();

    if (venueErr || !venue) {
      console.error("[agency/events] venue insert failed:", venueErr?.code, venueErr?.message);
      const hint =
        venueErr?.code === "42501"
          ? " Venue write permissions are not enabled in the database yet — please apply the latest Supabase migration."
          : "";
      return NextResponse.json(
        { error: `Could not save venue details.${hint || " Please try again."}` },
        { status: 400 }
      );
    }

    // 2. Create event
    const { data: eventRow, error: eventErr } = await supabase
      .from("events")
      .insert({
        org_id: membership.org_id,
        venue_id: venue.id,
        title: parsed.data.title,
        category: parsed.data.category,
        description: parsed.data.description,
        city: parsed.data.city,
        pay_type: parsed.data.payType,
        status,
        is_volunteer: parsed.data.isVolunteer,
        apply_open_at: applyOpenIso,
        apply_close_at: applyCloseIso,
        dress_code: parsed.data.dressCode || null,
        source_whatsapp_text: parsed.data.sourceWhatsappText || null,
        created_by: user.id,
      })
      .select("id, status")
      .single();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        { error: "Could not create event. Please check your details and try again." },
        { status: 400 }
      );
    }

    // Best-effort optional cover image URL
    if (parsed.data.coverImageUrl) {
      await supabase
        .from("events")
        .update({ cover_image_url: parsed.data.coverImageUrl })
        .eq("id", eventRow.id);
    }

    // 3. Create primary position
    const payAmount =
      parsed.data.payType === "paid" || parsed.data.payType === "stipend"
        ? parsed.data.payAmountInr ?? null
        : null;

    const { data: positionRow, error: posErr } = await supabase
      .from("positions")
      .insert({
        event_id: eventRow.id,
        title: parsed.data.roleTitle,
        headcount: parsed.data.headcount,
        confirmed_count: 0,
        pay_amount_inr: payAmount,
        gender_requirement: parsed.data.genderRequirement || null,
        gender_requirement_reason: parsed.data.genderRequirement
          ? parsed.data.genderRequirementReason.trim() ||
            "Role-specific gender requirement specified by organiser."
          : null,
      })
      .select("id")
      .single();

    if (posErr || !positionRow) {
      return NextResponse.json(
        { error: "Event created, but could not save position details." },
        { status: 400 }
      );
    }

    // Best-effort save of optional gender split spot counts
    if (
      parsed.data.maleHeadcount !== null &&
      parsed.data.maleHeadcount !== undefined
    ) {
      await supabase
        .from("positions")
        .update({
          male_headcount: parsed.data.maleHeadcount,
          female_headcount: parsed.data.femaleHeadcount ?? null,
        })
        .eq("id", positionRow.id);
    } else if (
      parsed.data.femaleHeadcount !== null &&
      parsed.data.femaleHeadcount !== undefined
    ) {
      await supabase
        .from("positions")
        .update({ female_headcount: parsed.data.femaleHeadcount })
        .eq("id", positionRow.id);
    }

    // 4. Multi-day / single-day shift schedule
    const shiftList =
      parsed.data.shifts.length > 0
        ? parsed.data.shifts
        : parsed.data.shiftDate && parsed.data.shiftStartTime && parsed.data.shiftEndTime
        ? [
            {
              date: parsed.data.shiftDate,
              startTime: parsed.data.shiftStartTime,
              endTime: parsed.data.shiftEndTime,
            },
          ]
        : [];

    const shiftInserts = shiftList
      .map((s, idx) => {
        const startAt = new Date(`${s.date}T${s.startTime}:00+05:30`);
        const endAt = new Date(`${s.date}T${s.endTime}:00+05:30`);
        if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) return null;
        if (endAt <= startAt) {
          endAt.setDate(endAt.getDate() + 1);
        }
        return {
          event_id: eventRow.id,
          position_id: positionRow.id,
          label:
            shiftList.length > 1
              ? `Day ${idx + 1} · ${s.startTime} – ${s.endTime}`
              : `${s.startTime} – ${s.endTime}`,
          start_at: startAt.toISOString(),
          end_at: endAt.toISOString(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (shiftInserts.length > 0) {
      await supabase.from("shifts").insert(shiftInserts);
    }

    // 5. Optional benefits
    if (parsed.data.benefits.length > 0) {
      await supabase.from("benefits").insert(
        parsed.data.benefits.map((label) => ({
          event_id: eventRow.id,
          label,
        }))
      );
    }

    // 6. Optional dynamic application form fields
    if (parsed.data.formFields.length > 0) {
      const { error: ffErr } = await supabase.from("event_form_fields").insert(
        parsed.data.formFields.map((f, idx) => ({
          event_id: eventRow.id,
          field_key: f.fieldKey,
          label: f.label,
          field_type: f.fieldType,
          required: f.required,
          description: f.description ?? null,
          placeholder: f.placeholder ?? null,
          reason: f.reason ?? null,
          options: f.options ?? [],
          display_order: f.displayOrder ?? idx,
          is_custom: Boolean(f.isCustom),
          validation_config: f.maxFiles ? { maxFiles: f.maxFiles } : {},
        }))
      );
      if (ffErr) {
        console.error("[agency/events] form fields insert failed:", ffErr.code, ffErr.message);
        return NextResponse.json(
          { error: `Event created, but could not save application requirements: ${ffErr.message}` },
          { status: 400 }
        );
      }
    }

    const message =
      wantsPublish && !isVerified
        ? "Saved as Draft — your agency is pending verification before publishing publicly."
        : status === "published"
        ? "Event published live!"
        : "Event saved as draft.";

    // Auto-create the private event group channel & welcome announcement
    try {
      const { data: channel } = await supabase
        .from("channels")
        .insert({
          event_id: eventRow.id,
          name: `${parsed.data.title} Crew Group`,
        })
        .select("id")
        .maybeSingle();
      if (channel?.id) {
        await supabase.from("messages").insert({
          channel_id: channel.id,
          sender_id: user.id,
          body: `Welcome to the private crew group for "${parsed.data.title}". Selected volunteers join automatically.`,
          is_announcement: true,
        });
      }
    } catch {
      // Best-effort auto-channel; /api/events/[id]/messages also auto-creates on first open
    }

    if (status === "published" && user.email) {
      const { data: organiserProfile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", user.id)
        .maybeSingle();
      const firstShift = shiftList[0];
      const dateLabel = firstShift
        ? `${firstShift.date} · ${firstShift.startTime} – ${firstShift.endTime}`
        : "Schedule saved in Crewor";
      const siteUrl = getSiteUrl(request);

      await sendEventPublishedAgencyEmail({
        to: user.email,
        name: organiserProfile?.display_name || "Organiser",
        eventTitle: parsed.data.title,
        roleTitle: parsed.data.roleTitle,
        dateLabel,
        headcount: parsed.data.headcount,
        eventUrl: `${siteUrl}/agency/events/${eventRow.id}`,
        baseUrl: siteUrl,
      });
    }

    return NextResponse.json({
      ok: true,
      eventId: eventRow.id,
      status: eventRow.status,
      message,
      redirectTo: "/agency/events",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not create event right now. Please try again." },
      { status: 500 }
    );
  }
}
