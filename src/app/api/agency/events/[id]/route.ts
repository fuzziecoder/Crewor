import { NextResponse } from "next/server";
import { z } from "zod";
import { BANNED_DOC_PATTERN } from "@/lib/forms/templates";
import { createClient } from "@/lib/supabase/server";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";
import { eventCategorySchema, payTypeSchema } from "@/lib/validation/events";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

const updateEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Event title must be at least 3 characters")
    .max(120)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed")
    .optional(),
  category: eventCategorySchema.optional(),
  city: z.string().trim().min(2).max(60).optional(),
  description: z
    .string()
    .trim()
    .max(2000)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed")
    .optional(),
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
    .nullable()
    .optional(),
  dressCode: z.string().trim().max(200).nullable().optional(),
  payType: payTypeSchema.optional(),
  payAmountInr: z.number().int().min(0).max(500000).nullable().optional(),
  headcount: z.number().int().min(1).max(2000).optional(),
  maleHeadcount: z.number().int().min(0).max(2000).nullable().optional(),
  femaleHeadcount: z.number().int().min(0).max(2000).nullable().optional(),
  genderRequirement: z.string().trim().max(40).nullable().optional(),
  genderRequirementReason: z.string().trim().max(240).nullable().optional(),
  roleTitle: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed")
    .optional(),
  status: z.enum(["draft", "published", "closed"]).optional(),
  isPaused: z.boolean().optional(),
  applyOpenAt: z.string().nullable().optional(),
  applyCloseAt: z.string().nullable().optional(),
  benefits: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  shifts: z
    .array(
      z.object({
        date: z.string().trim().min(1),
        startTime: z.string().trim().min(1),
        endTime: z.string().trim().min(1),
      })
    )
    .max(30)
    .optional(),
  formFields: z.array(formFieldPayloadSchema).max(40).optional(),
});

async function verifyOwnership(eventId: string) {
  if (!UUID_RE.test(eventId)) {
    return { error: NextResponse.json({ error: "Invalid event ID." }, { status: 400 }) };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  }

  const { data: evt, error: evtErr } = await supabase
    .from("events")
    .select(
      "id, org_id, title, category, city, description, dress_code, pay_type, status, is_volunteer, apply_open_at, apply_close_at, organisations(status), venues(id, name, map_url), positions(id, title, headcount, pay_amount_inr, gender_requirement, gender_requirement_reason), benefits(label), shifts(id, label, start_at, end_at)"
    )
    .eq("id", eventId)
    .maybeSingle();

  if (evtErr) {
    console.error("[agency/events/[id]] select error:", evtErr.code, evtErr.message);
    return {
      error: NextResponse.json(
        { error: `Could not load event: ${evtErr.message}` },
        { status: 400 }
      ),
    };
  }

  if (!evt) {
    return { error: NextResponse.json({ error: "Event not found." }, { status: 404 }) };
  }

  const [{ data: membership }, { data: profile }] = await Promise.all([
    supabase
      .from("memberships")
      .select("role")
      .eq("user_id", user.id)
      .eq("org_id", evt.org_id)
      .maybeSingle(),
    supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle(),
  ]);

  const allowedRoles = ["owner", "recruiter", "event_manager", "organiser"];
  const isAllowed =
    Boolean(profile?.is_admin) ||
    (Boolean(membership) && allowedRoles.includes(String(membership?.role)));

  if (!isAllowed) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to manage this event." },
        { status: 403 }
      ),
    };
  }

  return { supabase, evt, user };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyOwnership(id);
  if ("error" in auth) return auth.error;

  // Best-effort load of optional form fields, gender split, and cover_image_url
  const [{ data: fieldRows }, { data: posExtras }, { data: coverRow }] = await Promise.all([
    auth.supabase
      .from("event_form_fields")
      .select(
        "field_key, label, field_type, required, description, placeholder, reason, options, display_order, is_custom, validation_config"
      )
      .eq("event_id", id)
      .order("display_order", { ascending: true }),
    auth.supabase
      .from("positions")
      .select("id, male_headcount, female_headcount")
      .eq("event_id", id)
      .limit(1)
      .maybeSingle(),
    auth.supabase
      .from("events")
      .select("cover_image_url")
      .eq("id", id)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    event: {
      ...auth.evt,
      cover_image_url:
        coverRow && "cover_image_url" in coverRow ? coverRow.cover_image_url : null,
      male_headcount:
        posExtras && "male_headcount" in posExtras ? posExtras.male_headcount : null,
      female_headcount:
        posExtras && "female_headcount" in posExtras ? posExtras.female_headcount : null,
      form_fields: (fieldRows ?? []).map((f, idx) => ({
        fieldKey: String(f.field_key),
        label: String(f.label),
        fieldType: String(f.field_type),
        required: Boolean(f.required),
        description: f.description ? String(f.description) : undefined,
        placeholder: f.placeholder ? String(f.placeholder) : undefined,
        reason: f.reason ? String(f.reason) : undefined,
        options: Array.isArray(f.options) ? f.options.map(String) : undefined,
        displayOrder: Number(f.display_order ?? idx),
        isCustom: Boolean(f.is_custom),
        maxFiles: (f.validation_config as { maxFiles?: number } | null)?.maxFiles,
      })),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyOwnership(id);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = updateEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event update." },
      { status: 400 }
    );
  }

  const rawOrg = auth.evt.organisations as
    | { status?: string }
    | Array<{ status?: string }>
    | null;
  const org = Array.isArray(rawOrg) ? rawOrg[0] : rawOrg;

  if (parsed.data.status === "published" && org?.status !== "verified") {
    return NextResponse.json(
      { error: "Only verified agencies can publish events publicly." },
      { status: 403 }
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.category !== undefined) updateFields.category = parsed.data.category;
  if (parsed.data.city !== undefined) updateFields.city = parsed.data.city;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.coverImageUrl !== undefined) updateFields.cover_image_url = parsed.data.coverImageUrl;
  if (parsed.data.dressCode !== undefined) updateFields.dress_code = parsed.data.dressCode;
  if (parsed.data.payType !== undefined) updateFields.pay_type = parsed.data.payType;
  if (parsed.data.status !== undefined) updateFields.status = parsed.data.status;
  if (parsed.data.isPaused !== undefined) updateFields.is_paused = parsed.data.isPaused;
  if (parsed.data.applyOpenAt !== undefined) {
    updateFields.apply_open_at = parsed.data.applyOpenAt ? new Date(parsed.data.applyOpenAt).toISOString() : null;
  }
  if (parsed.data.applyCloseAt !== undefined) {
    updateFields.apply_close_at = parsed.data.applyCloseAt ? new Date(parsed.data.applyCloseAt).toISOString() : null;
  }

  if (Object.keys(updateFields).length > 0) {
    let { error: updateErr } = await auth.supabase
      .from("events")
      .update(updateFields)
      .eq("id", id);

    if (updateErr && /(is_paused|cover_image_url)/i.test(updateErr.message)) {
      const rest = { ...updateFields };
      if (/is_paused/i.test(updateErr.message)) delete rest.is_paused;
      if (/cover_image_url/i.test(updateErr.message)) delete rest.cover_image_url;
      if (Object.keys(rest).length > 0) {
        const retry = await auth.supabase.from("events").update(rest).eq("id", id);
        updateErr = retry.error;
      } else {
        updateErr = null;
      }
    }

    if (updateErr) {
      return NextResponse.json(
        { error: updateErr.message || "Could not update event." },
        { status: 400 }
      );
    }
  }

  // Update primary position
  const positions = Array.isArray(auth.evt.positions) ? auth.evt.positions : [];
  const primaryPos = positions[0] as { id?: string } | undefined;
  if (primaryPos?.id) {
    const posUpdate: Record<string, unknown> = {};
    if (parsed.data.headcount !== undefined) posUpdate.headcount = parsed.data.headcount;
    if (parsed.data.payAmountInr !== undefined) posUpdate.pay_amount_inr = parsed.data.payAmountInr;
    if (parsed.data.roleTitle !== undefined) posUpdate.title = parsed.data.roleTitle;
    if (parsed.data.genderRequirement !== undefined) {
      posUpdate.gender_requirement = parsed.data.genderRequirement || null;
      posUpdate.gender_requirement_reason = parsed.data.genderRequirement
        ? parsed.data.genderRequirementReason?.trim() ||
          "Role-specific gender requirement specified by organiser."
        : null;
    }

    if (Object.keys(posUpdate).length > 0) {
      await auth.supabase.from("positions").update(posUpdate).eq("id", primaryPos.id);
    }

    if (
      parsed.data.maleHeadcount !== undefined ||
      parsed.data.femaleHeadcount !== undefined
    ) {
      await auth.supabase
        .from("positions")
        .update({
          male_headcount: parsed.data.maleHeadcount ?? null,
          female_headcount: parsed.data.femaleHeadcount ?? null,
        })
        .eq("id", primaryPos.id);
    }
  }

  // Replace benefits if provided
  if (parsed.data.benefits !== undefined) {
    await auth.supabase.from("benefits").delete().eq("event_id", id);
    if (parsed.data.benefits.length > 0) {
      await auth.supabase.from("benefits").insert(
        parsed.data.benefits.map((label) => ({ event_id: id, label }))
      );
    }
  }

  // Replace shifts if provided
  if (parsed.data.shifts !== undefined && primaryPos?.id) {
    const validShifts = parsed.data.shifts
      .map((s, idx) => {
        const startAt = new Date(`${s.date}T${s.startTime}:00+05:30`);
        const endAt = new Date(`${s.date}T${s.endTime}:00+05:30`);
        if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) return null;
        if (endAt <= startAt) endAt.setDate(endAt.getDate() + 1);
        return {
          event_id: id,
          position_id: primaryPos.id,
          label:
            parsed.data.shifts!.length > 1
              ? `Day ${idx + 1} · ${s.startTime} – ${s.endTime}`
              : `${s.startTime} – ${s.endTime}`,
          start_at: startAt.toISOString(),
          end_at: endAt.toISOString(),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    await auth.supabase.from("shifts").delete().eq("event_id", id);
    if (validShifts.length > 0) {
      await auth.supabase.from("shifts").insert(validShifts);
    }
  }

  // Replace configured form fields if provided (previously submitted answers remain intact)
  if (parsed.data.formFields !== undefined) {
    const { error: delFfErr } = await auth.supabase
      .from("event_form_fields")
      .delete()
      .eq("event_id", id);
    if (delFfErr) {
      console.error("[agency/events/[id]] delete form_fields error:", delFfErr.code, delFfErr.message);
      return NextResponse.json(
        { error: `Could not update application requirements: ${delFfErr.message}` },
        { status: 400 }
      );
    }
    if (parsed.data.formFields.length > 0) {
      const { error: insFfErr } = await auth.supabase.from("event_form_fields").insert(
        parsed.data.formFields.map((f, idx) => ({
          event_id: id,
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
      if (insFfErr) {
        console.error("[agency/events/[id]] insert form_fields error:", insFfErr.code, insFfErr.message);
        return NextResponse.json(
          { error: `Could not save application requirements: ${insFfErr.message}` },
          { status: 400 }
        );
      }
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await verifyOwnership(id);
  if ("error" in auth) return auth.error;

  const { error: delErr } = await auth.supabase.from("events").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json(
      { error: delErr.message || "Could not delete event." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
