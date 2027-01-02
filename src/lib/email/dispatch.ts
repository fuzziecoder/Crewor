import { createAdminClient } from "@/lib/supabase/admin";
import { sendAgencyVerifiedEmail } from "./notifications";

/**
 * Looks up verified organisation owner emails strictly server-side after the
 * authenticated admin has already updated `organisations.status` via RLS/trigger.
 */
export async function dispatchAgencyVerifiedEmails(params: {
  orgId: string;
  orgName: string;
  agencyUrl: string;
  baseUrl?: string;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: orgOwner } = await admin
      .from("organisations")
      .select("created_by")
      .eq("id", params.orgId)
      .maybeSingle();

    const ownerIds = new Set<string>();
    if (orgOwner?.created_by) ownerIds.add(String(orgOwner.created_by));

    const { data: ownerMembers } = await admin
      .from("memberships")
      .select("user_id")
      .eq("org_id", params.orgId)
      .eq("role", "owner")
      .limit(5);
    for (const m of ownerMembers ?? []) {
      if (m.user_id) ownerIds.add(String(m.user_id));
    }

    for (const ownerId of ownerIds) {
      const [{ data: authRes }, { data: ownerProfile }] = await Promise.all([
        admin.auth.admin.getUserById(ownerId),
        admin.from("profiles").select("display_name").eq("id", ownerId).maybeSingle(),
      ]);
      const email = authRes?.user?.email;
      if (email) {
        await sendAgencyVerifiedEmail({
          to: email,
          name: ownerProfile?.display_name || "Organiser",
          orgName: params.orgName,
          agencyUrl: params.agencyUrl,
          baseUrl: params.baseUrl,
        });
      }
    }
  } catch {
    // Non-blocking: verification already succeeded in Postgres.
  }
}
