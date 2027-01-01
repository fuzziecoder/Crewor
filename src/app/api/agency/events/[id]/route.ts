import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";
import { eventCategorySchema, payTypeSchema } from "@/lib/validation/events";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  dressCode: z.string().trim().max(200).nullable().optional(),
  payType: payTypeSchema.optional(),
  payAmountInr: z.number().int().min(0).max(500000).nullable().optional(),
  headcount: z.number().int().min(1).max(2000).optional(),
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
      "id, org_id, title, category, city, description, dress_code, pay_type, status, is_volunteer, apply_open_at, apply_close_at, organisations(status), venues(id, name, map_url), positions(id, title, headcount, pay_amount_inr)"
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

  return NextResponse.json({ event: auth.evt });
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

    // Gracefully retry without is_paused if extensions migration isn't applied yet
    if (updateErr && "is_paused" in updateFields && /is_paused/i.test(updateErr.message)) {
      const rest = { ...updateFields };
      delete rest.is_paused;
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

  // Update primary position if headcount, payAmountInr, or roleTitle provided
  const positions = Array.isArray(auth.evt.positions) ? auth.evt.positions : [];
  const primaryPos = positions[0] as { id?: string } | undefined;
  if (
    primaryPos?.id &&
    (parsed.data.headcount !== undefined ||
      parsed.data.payAmountInr !== undefined ||
      parsed.data.roleTitle !== undefined)
  ) {
    const posUpdate: Record<string, unknown> = {};
    if (parsed.data.headcount !== undefined) posUpdate.headcount = parsed.data.headcount;
    if (parsed.data.payAmountInr !== undefined) posUpdate.pay_amount_inr = parsed.data.payAmountInr;
    if (parsed.data.roleTitle !== undefined) posUpdate.title = parsed.data.roleTitle;

    await auth.supabase.from("positions").update(posUpdate).eq("id", primaryPos.id);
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
