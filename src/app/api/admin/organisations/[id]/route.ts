import { NextResponse } from "next/server";
import { z } from "zod";
import { getSiteUrl } from "@/lib/auth/redirects";
import { getAppSession } from "@/lib/auth/session";
import { dispatchAgencyVerifiedEmails } from "@/lib/email/dispatch";
import { createClient } from "@/lib/supabase/server";

const patchOrgSchema = z.object({
  status: z.enum(["pending", "verified", "suspended"]),
  verificationNotes: z.string().trim().max(500).optional().default(""),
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
    return NextResponse.json({ error: "Invalid organisation ID." }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchOrgSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
      { status: 400 }
    );
  }

  try {
    // Use the authenticated admin's Supabase client so auth.uid() is populated
    // for BOTH Postgres RLS policies AND the organisations_guard_verification trigger.
    // (service_role has auth.uid() = NULL, which causes that trigger to reject updates.)
    const supabase = await createClient();

    const updatePayload: {
      status: "pending" | "verified" | "suspended";
      verification_notes: string | null;
      verified_at: string | null;
      verified_by: string | null;
    } = {
      status: parsed.data.status,
      verification_notes: parsed.data.verificationNotes || null,
      verified_at: parsed.data.status === "verified" ? new Date().toISOString() : null,
      verified_by: parsed.data.status === "verified" ? session.userId : null,
    };

    const { data: updated, error } = await supabase
      .from("organisations")
      .update(updatePayload)
      .eq("id", id)
      .select("id, name, city, status, verification_notes, verified_at, created_at")
      .single();

    if (error || !updated) {
      const msg = error?.message || "";
      if (msg.includes("Only platform admins")) {
        return NextResponse.json(
          {
            error:
              "Database admin check failed. Confirm creworadmin@gmail.com has is_admin = true and a verified email in Supabase.",
          },
          { status: 403 }
        );
      }
      if (error?.code === "42501") {
        return NextResponse.json(
          {
            error:
              "Permission denied by Postgres RLS. Run 202701010001_admin_console_and_blogs.sql in Supabase SQL Editor.",
          },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "Could not update organisation status." },
        { status: 400 }
      );
    }

    // organisations_guard_verification trigger already records org_status_changed;
    // record an additional admin note entry only when a verification note was provided.
    if (parsed.data.verificationNotes) {
      await supabase.from("audit_log").insert({
        actor_id: session.userId,
        org_id: updated.id,
        entity_type: "organisation",
        entity_id: updated.id,
        action:
          parsed.data.status === "verified"
            ? "admin_verify_org"
            : parsed.data.status === "suspended"
            ? "admin_reject_or_suspend_org"
            : "admin_reset_org_pending",
        metadata: {
          status: parsed.data.status,
          note: parsed.data.verificationNotes,
        },
      });
    }

    if (parsed.data.status === "verified") {
      const siteUrl = getSiteUrl(request);
      await dispatchAgencyVerifiedEmails({
        orgId: String(updated.id),
        orgName: String(updated.name),
        agencyUrl: `${siteUrl}/agency`,
        baseUrl: siteUrl,
      });
    }

    return NextResponse.json({
      ok: true,
      organisation: {
        id: String(updated.id),
        name: String(updated.name),
        city: String(updated.city),
        status: String(updated.status),
        verificationNotes: updated.verification_notes ? String(updated.verification_notes) : "",
        verifiedAt: updated.verified_at ? String(updated.verified_at) : null,
        createdAt: String(updated.created_at),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not update organisation right now." },
      { status: 500 }
    );
  }
}
