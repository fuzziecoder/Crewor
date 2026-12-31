import { NextResponse } from "next/server";
import { z } from "zod";
import { BANNED_DOC_PATTERN } from "@/lib/forms/templates";
import { createClient } from "@/lib/supabase/server";

const answerSchema = z.object({
  fieldKey: z
    .string()
    .min(1)
    .max(64)
    .refine((v) => !BANNED_DOC_PATTERN.test(v), "Aadhaar/PAN fields are not allowed"),
  fieldLabel: z
    .string()
    .min(1)
    .max(160)
    .refine((v) => !BANNED_DOC_PATTERN.test(v), "Aadhaar/PAN fields are not allowed"),
  value: z.unknown(),
  filePath: z.string().max(400).optional(),
});

const submitApplicationSchema = z.object({
  eventId: z.string().uuid("Invalid event ID."),
  positionId: z.string().uuid().optional(),
  answers: z.array(answerSchema).max(40).default([]),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("applications")
    .select(
      "id, event_id, status, qr_pass_code, created_at, events(title, city, pay_type), positions(title, pay_amount_inr)"
    )
    .eq("worker_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Could not load applications." }, { status: 400 });
  }

  return NextResponse.json({ applications: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = submitApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid application payload." },
      { status: 400 }
    );
  }

  // Ensure event exists and is published
  const { data: evt } = await supabase
    .from("events")
    .select("id, status, title, apply_open_at, apply_close_at, positions(id)")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (!evt || evt.status !== "published") {
    return NextResponse.json(
      { error: "This event is not open for applications." },
      { status: 404 }
    );
  }

  const now = Date.now();
  if (evt.apply_open_at && new Date(evt.apply_open_at).getTime() > now) {
    return NextResponse.json(
      { error: "Applications for this event have not opened yet." },
      { status: 400 }
    );
  }
  if (evt.apply_close_at && new Date(evt.apply_close_at).getTime() < now) {
    return NextResponse.json(
      { error: "Applications for this event have closed." },
      { status: 400 }
    );
  }

  // Prevent duplicate submission
  const { data: existing } = await supabase
    .from("applications")
    .select("id")
    .eq("event_id", parsed.data.eventId)
    .eq("worker_id", user.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "You have already applied to this event." },
      { status: 409 }
    );
  }

  const positions = Array.isArray(evt.positions) ? evt.positions : [];
  const positionId =
    parsed.data.positionId || (positions[0] as { id?: string } | undefined)?.id;

  const { data: created, error: appErr } = await supabase
    .from("applications")
    .insert({
      event_id: parsed.data.eventId,
      position_id: positionId,
      worker_id: user.id,
      status: "applied",
    })
    .select("id, status")
    .single();

  if (appErr || !created) {
    return NextResponse.json(
      { error: "Could not submit application. Please try again." },
      { status: 400 }
    );
  }

  if (parsed.data.answers.length > 0) {
    await supabase.from("application_answers").insert(
      parsed.data.answers.map((a) => ({
        application_id: created.id,
        field_key: a.fieldKey,
        field_label: a.fieldLabel,
        answer_value: a.value ?? null,
        file_path: a.filePath ?? null,
      }))
    );
  }

  return NextResponse.json({ ok: true, applicationId: created.id, status: created.status });
}
