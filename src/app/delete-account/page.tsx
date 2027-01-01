import type { Metadata } from "next";
import { DeleteAccountClient } from "@/components/legal/delete-account-client";
import { LegalContactBlock, LegalSection, LegalShell } from "@/components/legal/legal-shell";
import { getAppSession } from "@/lib/auth/session";
import { LEGAL_CONFIG } from "@/lib/legal/config";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Delete Account — CREWOR",
  description:
    "Request permanent deletion of your CREWOR account and associated profile data.",
};

export default async function DeleteAccountPage() {
  const session = await getAppSession();
  let selectedEventTitles: string[] = [];

  if (session?.userId) {
    try {
      const admin = createAdminClient();
      const [{ data: selectedApps }, { data: activeAssignments }] = await Promise.all([
        admin
          .from("applications")
          .select("event_id, events(title)")
          .eq("worker_id", session.userId)
          .eq("status", "selected")
          .limit(10),
        admin
          .from("assignments")
          .select("event_id, events(title)")
          .eq("worker_id", session.userId)
          .limit(10),
      ]);

      const titleByEvent = new Map<string, string>();
      for (const row of [...(selectedApps ?? []), ...(activeAssignments ?? [])]) {
        const rawEvt = row.events as { title?: string } | Array<{ title?: string }> | null;
        const evt = Array.isArray(rawEvt) ? rawEvt[0] : rawEvt;
        titleByEvent.set(String(row.event_id), evt?.title ? String(evt.title) : "Selected event");
      }
      selectedEventTitles = Array.from(titleByEvent.values());
    } catch {
      selectedEventTitles = [];
    }
  }

  return (
    <LegalShell
      activePath="/delete-account"
      title="Delete Account"
      subtitle="Delete your CREWOR account anytime — personal details are wiped immediately and organisers are notified if you were selected."
    >
      <LegalSection title="Immediate self-service deletion">
        <DeleteAccountClient
          isAuthenticated={Boolean(session)}
          userEmail={session?.email ?? null}
          privacyEmail={LEGAL_CONFIG.privacyEmail}
          selectedEventTitles={selectedEventTitles}
        />
      </LegalSection>

      <LegalSection title="What gets deleted vs. retained">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Wiped immediately:</strong> Your real email, phone number, login access,
            profile bio, skills, languages, date of birth and uploaded Cloudinary profile photo.
          </li>
          <li>
            <strong>If you were selected for an event:</strong> You are automatically withdrawn,
            your seat is freed for another crew member, and the event organiser receives an in-app
            notification (showing &ldquo;Deleted User&rdquo;).
          </li>
          <li>
            <strong>Anonymous history retained:</strong> Non-personal event, attendance, payment
            and audit records remain anonymized as &ldquo;Deleted User&rdquo; so platform history
            and legal compliance stay intact.
          </li>
          <li>
            <strong>External Agencies:</strong> Details already shared with an Agency after
            selection may remain in that Agency&apos;s own records; contact them directly for
            their separate retention practices.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Need help deleting your account?">
        <LegalContactBlock />
      </LegalSection>
    </LegalShell>
  );
}
