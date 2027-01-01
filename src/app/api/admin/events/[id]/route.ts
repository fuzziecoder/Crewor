import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";

const patchEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed")
    .optional(),
  city: z.string().trim().min(2).max(60).optional(),
  category: z.string().trim().min(2).max(50).optional(),
  description: z
    .string()
    .trim()
    .max(2000)
    .refine((v) => v === "" || !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed")
    .optional(),
  payType: z.enum(["paid", "unpaid", "ngo", "for_cause"]).optional(),
  status: z.enum(["draft", "published", "closed", "cancelled"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event update." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();
    const update: Record<string, unknown> = {};
    if (parsed.data.title !== undefined) update.title = parsed.data.title;
    if (parsed.data.city !== undefined) update.city = parsed.data.city;
    if (parsed.data.category !== undefined) update.category = parsed.data.category;
    if (parsed.data.description !== undefined) update.description = parsed.data.description || null;
    if (parsed.data.payType !== undefined) {
      update.pay_type = parsed.data.payType;
      update.is_volunteer =
        parsed.data.payType === "unpaid" ||
        parsed.data.payType === "ngo" ||
        parsed.data.payType === "for_cause";
    }
    if (parsed.data.status !== undefined) update.status = parsed.data.status;

    const { data: updated, error } = await admin
      .from("events")
      .update(update)
      .eq("id", id)
      .select("id, org_id, title, city, category, description, pay_type, status")
      .single();

    if (error || !updated) {
      const msg = error?.message || "";
      return NextResponse.json(
        {
          error: msg.includes("Only verified agencies")
            ? "Only verified agencies can publish events. Verify the organiser first."
            : "Could not update event.",
        },
        { status: 400 }
      );
    }

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      org_id: updated.org_id,
      entity_type: "event",
      entity_id: updated.id,
      action: "admin_update_event",
      metadata: { updatedFields: Object.keys(update), status: updated.status },
    });

    revalidatePath("/events");
    revalidatePath(`/events/${id}`);
    revalidatePath("/api/events");

    return NextResponse.json({ ok: true, event: updated });
  } catch {
    return NextResponse.json(
      { error: "Could not update event right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("events")
      .select("id, org_id, title")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const { error } = await admin.from("events").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: "Could not delete event." }, { status: 400 });
    }

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      org_id: existing.org_id,
      entity_type: "event",
      entity_id: existing.id,
      action: "admin_delete_event",
      metadata: { title: existing.title },
    });

    revalidatePath("/events");
    revalidatePath("/api/events");

    return NextResponse.json({ ok: true, deletedId: id });
  } catch {
    return NextResponse.json(
      { error: "Could not delete event right now." },
      { status: 500 }
    );
  }
}
