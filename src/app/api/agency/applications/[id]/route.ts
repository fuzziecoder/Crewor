import { NextResponse } from "next/server";
import { z } from "zod";
import { getSiteUrl } from "@/lib/auth/redirects";
import { sendEventSelectionOfferEmail } from "@/lib/email/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const updateSchema = z.object({
  status: z.enum(["applied", "shortlisted", "selected", "confirmed", "waitlisted", "rejected"]),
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
  const { data: app, error: appErr } = await supabase
    .from("applications")
    .select("id, worker_id, event_id, events(org_id, title)")
    .eq("id", id)
    .maybeSingle();

  if (appErr || !app) {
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
    parsed.data.status === "selected" ||
    parsed.data.status === "confirmed";

  const qrPassCode = shouldIssueQr
    ? `CRW-${id.replace(/-/g, "").slice(0, 10).toUpperCase()}`
    : null;

  const dbStatus = parsed.data.status === "confirmed" ? "selected" : parsed.data.status;

  // Always update core `status` first so missing optional columns never block status updates
  const { data: updated, error } = await supabase
    .from("applications")
    .update({ status: dbStatus })
    .eq("id", id)
    .select("id, status")
    .single();

  if (error || !updated) {
    console.error("[agency/applications] update error:", error?.code, error?.message);
    return NextResponse.json(
      { error: error?.message || "Could not update application status." },
      { status: 400 }
    );
  }

  // Best-effort update of optional extension columns if present in Postgres
  if (qrPassCode || parsed.data.internalNotes !== undefined) {
    const extras: Record<string, unknown> = {};
    if (qrPassCode) extras.qr_pass_code = qrPassCode;
    if (parsed.data.internalNotes !== undefined) {
      extras.internal_notes = parsed.data.internalNotes;
    }
    await supabase.from("applications").update(extras).eq("id", id);
  }

  // Auto-join selected volunteers into the event's private chat group
  if (dbStatus === "selected") {
    try {
      let { data: channel } = await supabase
        .from("channels")
        .select("id")
        .eq("event_id", app.event_id)
        .maybeSingle();

      if (!channel) {
        const { data: createdChannel } = await supabase
          .from("channels")
          .insert({
            event_id: app.event_id,
            name: `${evt.title ?? "Event"} Crew Group`,
          })
          .select("id")
          .maybeSingle();
        channel = createdChannel;
      }

      const { data: workerProfile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", app.worker_id)
        .maybeSingle();

      if (channel?.id) {
        await supabase.from("messages").insert({
          channel_id: channel.id,
          sender_id: user.id,
          body: `${workerProfile?.display_name || "A volunteer"} joined the event group.`,
          is_announcement: true,
        });
      }

      // Send selection offer email strictly to this selected worker via Resend
      const admin = createAdminClient();
      const [{ data: workerAuth }, { data: fullEvent }] = await Promise.all([
        admin.auth.admin.getUserById(app.worker_id),
        admin
          .from("events")
          .select(
            "title, city, pay_type, venues(name), positions(title, pay_amount_inr), shifts(start_at, label)"
          )
          .eq("id", app.event_id)
          .maybeSingle(),
      ]);

      const workerEmail = workerAuth?.user?.email;
      if (workerEmail) {
        const rawVenue = fullEvent?.venues as
          | { name?: string }
          | Array<{ name?: string }>
          | null;
        const venueName = (Array.isArray(rawVenue) ? rawVenue[0] : rawVenue)?.name;
        const posList = Array.isArray(fullEvent?.positions) ? fullEvent.positions : [];
        const firstPos = posList[0] as
          | { title?: string; pay_amount_inr?: number | null }
          | undefined;
        const shiftList = Array.isArray(fullEvent?.shifts) ? fullEvent.shifts : [];
        const firstShift = shiftList[0] as
          | { start_at?: string | null; label?: string | null }
          | undefined;
        const dateLabel = firstShift?.start_at
          ? new Date(firstShift.start_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }) + (firstShift.label ? ` · ${firstShift.label}` : "")
          : "Check event group for reporting schedule";
        const payLabel =
          fullEvent?.pay_type === "unpaid"
            ? "Volunteer / Non-cash benefits"
            : firstPos?.pay_amount_inr
            ? `₹${firstPos.pay_amount_inr}`
            : String(fullEvent?.pay_type ?? "See event details");
        const siteUrl = getSiteUrl(request);

        await sendEventSelectionOfferEmail({
          to: workerEmail,
          name: workerProfile?.display_name || "Crew Member",
          eventTitle: String(fullEvent?.title ?? evt.title ?? "Crewor Event"),
          roleTitle: firstPos?.title || "Crew Member",
          dateLabel,
          venue: venueName
            ? `${venueName}${fullEvent?.city ? `, ${fullEvent.city}` : ""}`
            : String(fullEvent?.city ?? "See event group"),
          payLabel,
          offerUrl: `${siteUrl}/events/${app.event_id}/group`,
          baseUrl: siteUrl,
        });
      }
    } catch {
      // Non-fatal: group auto-creates on first visit too & email failures never block selection
    }
  }

  // Send in-app notification to volunteer
  await supabase.from("notifications").insert({
    user_id: app.worker_id,
    title: `Application ${dbStatus}`,
    body: shouldIssueQr
      ? `Your application for "${evt.title ?? "an event"}" is ${dbStatus}. Your unique QR Crew Pass is ready in My Shifts and your private event group is open.`
      : `Your application status for "${evt.title ?? "an event"}" was updated to ${dbStatus}.`,
    link: dbStatus === "selected" ? `/events/${app.event_id}/group` : shouldIssueQr ? "/schedule" : "/applications",
  });

  return NextResponse.json({
    ok: true,
    application: { ...updated, qr_pass_code: qrPassCode },
  });
}
