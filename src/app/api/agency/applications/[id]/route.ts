import { NextResponse } from "next/server";
import { z } from "zod";
import { isContactRevealStatus, resolveCardContact } from "@/lib/profile/contact-reveal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const updateSchema = z.object({
  status: z.enum(["applied", "shortlisted", "selected", "waitlisted", "rejected", "withdrawn"]),
  internalNotes: z.string().trim().max(1000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status update." }, { status: 400 });
  }

  // Verify the application belongs to an event owned by this user's agency
  const { data: app } = await supabase
    .from("applications")
    .select("id, worker_id, event_id, qr_pass_code, events(org_id, title)")
    .eq("id", id)
    .maybeSingle();

  if (!app) {
    return NextResponse.json({ error: "Application not found or access denied." }, { status: 404 });
  }

  const rawEvt = app.events as
    | { org_id?: string; title?: string }
    | Array<{ org_id?: string; title?: string }>
    | null;
  const evt = Array.isArray(rawEvt) ? rawEvt[0] : rawEvt;

  if (!evt?.org_id) {
    return NextResponse.json({ error: "Event ownership could not be verified." }, { status: 403 });
  }

  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("org_id", evt.org_id)
    .maybeSingle();

  const allowedRoles = ["owner", "recruiter", "event_manager", "organiser"];
  if (!membership || !allowedRoles.includes(String(membership.role))) {
    return NextResponse.json(
      { error: "You do not have permission to manage applications for this event." },
      { status: 403 }
    );
  }

  const shouldIssueQr =
    parsed.data.status === "shortlisted" ||
    parsed.data.status === "selected";

  const qrPassCode =
    app.qr_pass_code ||
    (shouldIssueQr
      ? `CRW-${id.replace(/-/g, "").slice(0, 10).toUpperCase()}`
      : null);

  const { data: updated, error } = await supabase
    .from("applications")
    .update({
      status: parsed.data.status,
      internal_notes: parsed.data.internalNotes ?? undefined,
      qr_pass_code: qrPassCode,
    })
    .eq("id", id)
    .select("id, status, qr_pass_code")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: "Could not update application status." }, { status: 400 });
  }

  // Send in-app notification to volunteer
  await supabase.from("notifications").insert({
    user_id: app.worker_id,
    title: `Application ${parsed.data.status}`,
    body: shouldIssueQr
      ? `Your application for "${evt.title ?? "an event"}" is ${parsed.data.status}. Your unique QR Crew Pass is ready in My Shifts.`
      : `Your application status for "${evt.title ?? "an event"}" was updated to ${parsed.data.status}.`,
    link: shouldIssueQr ? "/schedule" : "/applications",
  });

  // Contact details are strictly hidden before selection and revealed automatically when status is 'selected'.
  let contact = resolveCardContact({ status: parsed.data.status });

  if (isContactRevealStatus(parsed.data.status)) {
    try {
      const admin = createAdminClient();
      const [{ data: contactRow }, { data: authData }] = await Promise.all([
        admin
          .from("profile_contacts")
          .select("phone")
          .eq("user_id", app.worker_id)
          .maybeSingle(),
        admin.auth.admin.getUserById(app.worker_id),
      ]);

      contact = resolveCardContact({
        status: parsed.data.status,
        phone: contactRow?.phone ?? null,
        email: authData?.user?.email ?? null,
      });
    } catch {
      contact = resolveCardContact({ status: "applied" });
    }
  }

  return NextResponse.json({ ok: true, application: updated, contact });
}
