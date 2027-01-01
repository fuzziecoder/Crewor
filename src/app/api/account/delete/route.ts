import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteCloudinaryImage } from "@/lib/cloudinary/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const deleteSchema = z.object({
  confirm: z.literal("DELETE"),
});

/**
 * Self-service account deletion (Option B: Allow anytime + Anonymize + Notify organiser).
 * Works safely for workers (including selected crew), organisers, and team leaders:
 *   1. Withdraws active applications, removes active assignments, decrements confirmed_count.
 *   2. Notifies organisers of any event where the user was selected/assigned.
 *   3. Deletes Cloudinary avatar and wipes private phone contact & personal profile fields.
 *   4. Anonymizes email & permanently bans login in Supabase Auth while preserving
 *      anonymous audit/event/attendance/payment integrity (zero FK crashes).
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Sign in required to delete your account." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Type DELETE in capital letters to confirm account deletion." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const userId = user.id;

    // 1. Capture profile avatar ID + active selected applications/assignments BEFORE wiping.
    const [{ data: profile }, { data: selectedApps }, { data: activeAssignments }] =
      await Promise.all([
        admin
          .from("profiles")
          .select("display_name, avatar_public_id")
          .eq("id", userId)
          .maybeSingle(),
        admin
          .from("applications")
          .select("id, event_id, position_id, status, events(title, org_id, created_by)")
          .eq("worker_id", userId)
          .in("status", ["applied", "shortlisted", "waitlisted", "selected"]),
        admin
          .from("assignments")
          .select("id, event_id, position_id, events(title, org_id, created_by)")
          .eq("worker_id", userId),
      ]);

    const oldPublicId = profile?.avatar_public_id as string | null | undefined;
    const formerName =
      typeof profile?.display_name === "string" && profile.display_name.trim()
        ? profile.display_name.trim()
        : "A crew member";

    // Build deduplicated list of events where the user was selected/assigned so we notify organisers.
    const notifyTargets = new Map<string, { eventId: string; title: string; organiserId: string; orgId: string }>();

    for (const row of selectedApps ?? []) {
      if (String(row.status) !== "selected") continue;
      const rawEvt = row.events as
        | { title?: string; org_id?: string; created_by?: string }
        | Array<{ title?: string; org_id?: string; created_by?: string }>
        | null;
      const evt = Array.isArray(rawEvt) ? rawEvt[0] : rawEvt;
      if (evt?.created_by && evt.created_by !== userId) {
        notifyTargets.set(String(row.event_id), {
          eventId: String(row.event_id),
          title: evt.title ? String(evt.title) : "your event",
          organiserId: String(evt.created_by),
          orgId: evt.org_id ? String(evt.org_id) : "",
        });
      }
    }

    for (const row of activeAssignments ?? []) {
      const rawEvt = row.events as
        | { title?: string; org_id?: string; created_by?: string }
        | Array<{ title?: string; org_id?: string; created_by?: string }>
        | null;
      const evt = Array.isArray(rawEvt) ? rawEvt[0] : rawEvt;
      if (evt?.created_by && evt.created_by !== userId) {
        notifyTargets.set(String(row.event_id), {
          eventId: String(row.event_id),
          title: evt.title ? String(evt.title) : "your event",
          organiserId: String(evt.created_by),
          orgId: evt.org_id ? String(evt.org_id) : "",
        });
      }
    }

    // 2. Withdraw open applications & free up confirmed seats on positions.
    if ((selectedApps ?? []).length > 0) {
      await admin
        .from("applications")
        .update({ status: "withdrawn" })
        .eq("worker_id", userId)
        .in("status", ["applied", "shortlisted", "waitlisted", "selected"]);
    }

    const positionDecrements = new Map<string, number>();
    for (const a of activeAssignments ?? []) {
      const pid = String(a.position_id);
      positionDecrements.set(pid, (positionDecrements.get(pid) ?? 0) + 1);
    }

    if ((activeAssignments ?? []).length > 0) {
      await admin.from("assignments").delete().eq("worker_id", userId);

      for (const [positionId, dec] of positionDecrements.entries()) {
        const { data: pos } = await admin
          .from("positions")
          .select("confirmed_count")
          .eq("id", positionId)
          .maybeSingle();
        if (pos) {
          const nextCount = Math.max(0, Number(pos.confirmed_count || 0) - dec);
          await admin
            .from("positions")
            .update({ confirmed_count: nextCount })
            .eq("id", positionId);
        }
      }
    }

    // 3. Notify affected organisers (best-effort; never block user deletion on notification errors).
    if (notifyTargets.size > 0) {
      const notifications = Array.from(notifyTargets.values()).map((target) => ({
        user_id: target.organiserId,
        type: "crew_withdrawn",
        title: "Selected crew member deleted their account",
        body: `${formerName} deleted their Crewor account and was automatically withdrawn from "${target.title}". Their seat is now open again.`,
        payload: { event_id: target.eventId },
      }));
      await admin.from("notifications").insert(notifications);
    }

    // 4. Delete Cloudinary avatar & wipe private contact number.
    await deleteCloudinaryImage(oldPublicId);

    await admin
      .from("profile_contacts")
      .update({ phone: null, phone_share_consent: false })
      .eq("user_id", userId);

    // 5. Anonymize public.profiles (clears all personal info; preserves anonymous audit/event FKs).
    const anonymizeFields: Record<string, unknown> = {
      display_name: "Deleted User",
      city: null,
      dob: null,
      age_confirmed_at: null,
      avatar_url: null,
      avatar_public_id: null,
      bio: null,
      skills: [],
      languages: [],
    };

    const { error: softDisableError } = await admin
      .from("profiles")
      .update({ ...anonymizeFields, is_active: false })
      .eq("id", userId);

    if (softDisableError) {
      // Fallback if 202701010003_safe_account_deletion.sql hasn't been executed yet:
      // still wipe all personal profile fields cleanly (Auth login ban below prevents sign-in).
      await admin.from("profiles").update(anonymizeFields).eq("id", userId);
    }

    // Remove organisation memberships? Keep 'owner' intact only if needed for FK history,
    // no personal info remains since profile is anonymized and Auth login is permanently disabled.

    // 6. Anonymize email & permanently disable Supabase Auth login so the real email is wiped
    //    and cannot be used to sign back in, while keeping foreign-key history intact.
    const randomEmail = `deleted-${userId.replace(/-/g, "").slice(0, 12)}-${Date.now()}@deleted.crewor.local`;
    const randomPassword = randomBytes(32).toString("hex");

    const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
      email: randomEmail,
      email_confirm: true,
      password: randomPassword,
      ban_duration: "876000h", // 100 years
      user_metadata: { deleted: true },
    });

    if (authUpdateError) {
      return NextResponse.json(
        { error: "Profile anonymized, but login deactivation failed. Contact support." },
        { status: 500 }
      );
    }

    await admin.from("audit_log").insert({
      actor_id: userId,
      entity_type: "account",
      entity_id: userId,
      action: "user_self_delete_anonymize",
      metadata: {
        notifiedOrganisers: notifyTargets.size,
        freedAssignments: (activeAssignments ?? []).length,
      },
    });

    // Clear session cookies cleanly.
    await supabase.auth.signOut().catch(() => {});

    return NextResponse.json({
      ok: true,
      notifiedOrganisers: notifyTargets.size,
      message:
        notifyTargets.size > 0
          ? `Your account has been deleted. ${notifyTargets.size} event organiser${notifyTargets.size > 1 ? "s were" : " was"} notified and your seat was released.`
          : "Your Crewor account has been permanently deleted.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not delete your account right now. Please contact support." },
      { status: 500 }
    );
  }
}
