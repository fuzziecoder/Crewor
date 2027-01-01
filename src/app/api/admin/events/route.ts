import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { containsAadhaarLikeNumber } from "@/lib/validation/auth";

const createOfficialEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(120)
    .refine((v) => !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
  city: z.string().trim().min(2, "City is required").max(60),
  category: z.string().trim().min(2).max(50).default("Corporate"),
  description: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default("")
    .refine((v) => v === "" || !containsAadhaarLikeNumber(v), "Aadhaar numbers are not allowed"),
  payType: z.enum(["paid", "unpaid", "ngo", "for_cause"]).default("paid"),
  roleTitle: z.string().trim().min(2, "Role title is required").max(80).default("Crew Member"),
  headcount: z.coerce.number().int().min(1).max(500).default(10),
  payAmountInr: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  dressCode: z.string().trim().max(120).optional().default(""),
  status: z.enum(["draft", "published"]).default("published"),
});

export async function POST(request: Request) {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createOfficialEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check event details." },
      { status: 400 }
    );
  }

  try {
    const admin = createAdminClient();

    // Find or create the single official Crewor platform organisation.
    let { data: officialOrg } = await admin
      .from("organisations")
      .select("id")
      .eq("name", "Crewor Official")
      .limit(1)
      .maybeSingle();

    if (!officialOrg?.id) {
      const insertOrg = await admin
        .from("organisations")
        .insert({
          name: "Crewor Official",
          city: parsed.data.city,
          status: "verified",
          verified_at: new Date().toISOString(),
          verified_by: session.userId,
          created_by: session.userId,
          is_official: true,
        })
        .select("id")
        .single();

      if (insertOrg.error) {
        // Fallback if is_official column hasn't been added yet.
        const fallbackOrg = await admin
          .from("organisations")
          .insert({
            name: "Crewor Official",
            city: parsed.data.city,
            status: "verified",
            verified_at: new Date().toISOString(),
            verified_by: session.userId,
            created_by: session.userId,
          })
          .select("id")
          .single();

        if (fallbackOrg.error || !fallbackOrg.data) {
          return NextResponse.json(
            { error: "Could not initialize Crewor Official organisation." },
            { status: 500 }
          );
        }
        officialOrg = fallbackOrg.data;
      } else {
        officialOrg = insertOrg.data;
      }
    }

    const isVolunteer =
      parsed.data.payType === "unpaid" ||
      parsed.data.payType === "ngo" ||
      parsed.data.payType === "for_cause";

    const { data: createdEvent, error: evtError } = await admin
      .from("events")
      .insert({
        org_id: officialOrg.id,
        title: parsed.data.title,
        city: parsed.data.city,
        category: parsed.data.category,
        description: parsed.data.description || null,
        pay_type: parsed.data.payType,
        is_volunteer: isVolunteer,
        dress_code: parsed.data.dressCode || null,
        status: parsed.data.status,
        created_by: session.userId,
      })
      .select("id, title, city, category, status, pay_type, created_at")
      .single();

    if (evtError || !createdEvent) {
      const msg = evtError?.message || "";
      return NextResponse.json(
        {
          error: msg.includes("Only verified agencies")
            ? "Crewor Official organisation is not verified yet. Verify it in Organisers first."
            : "Could not create official event.",
        },
        { status: 400 }
      );
    }

    const { error: posError } = await admin.from("positions").insert({
      event_id: createdEvent.id,
      title: parsed.data.roleTitle,
      headcount: parsed.data.headcount,
      pay_amount_inr:
        isVolunteer ? 0 : parsed.data.payAmountInr != null ? parsed.data.payAmountInr : null,
    });

    if (posError) {
      await admin.from("events").delete().eq("id", createdEvent.id);
      return NextResponse.json(
        { error: "Event role could not be saved. Please check your database schema." },
        { status: 400 }
      );
    }

    await admin.from("audit_log").insert({
      actor_id: session.userId,
      org_id: officialOrg.id,
      entity_type: "event",
      entity_id: createdEvent.id,
      action: "admin_create_official_event",
      metadata: { title: createdEvent.title, status: createdEvent.status },
    });

    revalidatePath("/events");
    revalidatePath("/api/events");

    return NextResponse.json({ ok: true, event: createdEvent }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not create official event right now." },
      { status: 500 }
    );
  }
}
