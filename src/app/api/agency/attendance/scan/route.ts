import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const scanSchema = z.object({
  code: z.string().trim().min(4, "Enter or scan a valid QR pass code.").max(64),
  action: z.enum(["check_in", "check_out"]).default("check_in"),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = scanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid QR pass code." },
      { status: 400 }
    );
  }

  // Verify user belongs to an agency
  const { data: memberships } = await supabase
    .from("memberships")
    .select("org_id, role")
    .eq("user_id", user.id)
    .limit(10);

  const allowedRoles = ["owner", "recruiter", "event_manager", "organiser", "team_leader"];
  const ownedOrgIds = (memberships ?? [])
    .filter((m) => allowedRoles.includes(String(m.role)))
    .map((m) => String(m.org_id));

  if (ownedOrgIds.length === 0) {
    return NextResponse.json(
      { error: "Only authorised agency staff or team leaders can scan QR passes." },
      { status: 403 }
    );
  }

  // Normalize scanned code: "CRW-ABCD123456" -> prefix "abcd123456"
  const cleaned = parsed.data.code.trim().toUpperCase();
  const hexPrefix = cleaned.replace(/^CRW-/, "").replace(/[^A-F0-9]/g, "").toLowerCase();

  if (hexPrefix.length < 6) {
    return NextResponse.json(
      { error: "QR pass code format is invalid. Expected format: CRW-XXXXXXXXXX." },
      { status: 400 }
    );
  }

  // Load shortlisted/selected applications ONLY for events owned by this agency
  const { data: apps, error: appsErr } = await supabase
    .from("applications")
    .select(
      "id, status, event_id, position_id, worker_id, events!inner(id, org_id, title), positions(title), profiles(display_name)"
    )
    .in("events.org_id", ownedOrgIds)
    .in("status", ["shortlisted", "selected"])
    .limit(500);

  if (appsErr) {
    return NextResponse.json({ error: appsErr.message }, { status: 400 });
  }

  const matched = (apps ?? []).find((row) =>
    String(row.id).replace(/-/g, "").toLowerCase().startsWith(hexPrefix)
  );

  if (!matched) {
    return NextResponse.json(
      { error: "No matching shortlisted or selected volunteer pass found for your agency's events." },
      { status: 404 }
    );
  }

  const evt = Array.isArray(matched.events)
    ? matched.events[0]
    : (matched.events as { id?: string; org_id?: string; title?: string } | null);
  const pos = Array.isArray(matched.positions)
    ? matched.positions[0]
    : (matched.positions as { title?: string } | null);
  const profile = Array.isArray(matched.profiles)
    ? matched.profiles[0]
    : (matched.profiles as { display_name?: string | null } | null);

  const workerName = profile?.display_name || "Volunteer";
  const eventTitle = evt?.title || "Event";
  const roleTitle = pos?.title || "Crew";
  const nowIso = new Date().toISOString();

  // Check if an assignment exists for this worker+event; create if needed
  let assignmentId: string | null = null;
  const { data: existingAssign } = await supabase
    .from("assignments")
    .select("id")
    .eq("event_id", matched.event_id)
    .eq("worker_id", matched.worker_id)
    .maybeSingle();

  if (existingAssign?.id) {
    assignmentId = String(existingAssign.id);
  } else {
    const { data: newAssign } = await supabase
      .from("assignments")
      .insert({
        event_id: matched.event_id,
        position_id: matched.position_id,
        worker_id: matched.worker_id,
      })
      .select("id")
      .maybeSingle();
    if (newAssign?.id) assignmentId = String(newAssign.id);
  }

  let duplicate = false;
  let checkedInAt = nowIso;

  if (assignmentId) {
    const { data: existingAtt } = await supabase
      .from("attendance")
      .select("id, check_in_at, check_out_at")
      .eq("assignment_id", assignmentId)
      .maybeSingle();

    if (parsed.data.action === "check_in") {
      if (existingAtt?.check_in_at) {
        duplicate = true;
        checkedInAt = String(existingAtt.check_in_at);
      } else if (existingAtt?.id) {
        await supabase
          .from("attendance")
          .update({ check_in_at: nowIso, scanned_by: user.id })
          .eq("id", existingAtt.id);
      } else {
        await supabase.from("attendance").insert({
          assignment_id: assignmentId,
          event_id: matched.event_id,
          worker_id: matched.worker_id,
          check_in_at: nowIso,
          scanned_by: user.id,
        });
      }
    } else {
      if (existingAtt?.check_out_at) {
        duplicate = true;
        checkedInAt = String(existingAtt.check_out_at);
      } else if (existingAtt?.id) {
        await supabase
          .from("attendance")
          .update({ check_out_at: nowIso, scanned_by: user.id })
          .eq("id", existingAtt.id);
      } else {
        await supabase.from("attendance").insert({
          assignment_id: assignmentId,
          event_id: matched.event_id,
          worker_id: matched.worker_id,
          check_in_at: nowIso,
          check_out_at: nowIso,
          scanned_by: user.id,
        });
      }
    }
  }

  // Record notification so volunteer sees attendance confirmation immediately
  if (!duplicate) {
    await supabase.from("notifications").insert({
      user_id: matched.worker_id,
      title:
        parsed.data.action === "check_in"
          ? "Attendance marked ✓ (Checked in)"
          : "Attendance marked ✓ (Checked out)",
      body: `Your QR pass for "${eventTitle}" was verified and marked ${
        parsed.data.action === "check_in" ? "present" : "checked out"
      }.`,
      link: "/schedule",
    });
  }

  return NextResponse.json({
    ok: true,
    duplicate,
    action: parsed.data.action,
    code: `CRW-${String(matched.id).replace(/-/g, "").slice(0, 10).toUpperCase()}`,
    workerName,
    eventTitle,
    roleTitle,
    timestamp: checkedInAt,
    message: duplicate
      ? `Already ${parsed.data.action === "check_in" ? "checked in" : "checked out"} — duplicate scan blocked.`
      : `${workerName} marked ${parsed.data.action === "check_in" ? "present (checked in)" : "checked out"}!`,
  });
}
