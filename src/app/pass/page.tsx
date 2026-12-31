import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { QrTicketCard } from "@/components/shifts/qr-ticket-card";
import { getAppSession } from "@/lib/auth/session";
import { DEMO_EVENTS } from "@/lib/data/demo-data";

export default async function QrPassPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?next=/pass");

  const event = DEMO_EVENTS[0]!;
  const code = "CRW-2027-KAV-0042";

  return (
    <AppShell
      role={session.role}
      title="QR Pass"
      subtitle="Show this to your team leader for check-in & check-out."
    >
      <QrTicketCard
        eventTitle={event.title}
        dateLabel={event.dateLabel}
        timeLabel={event.shiftLabel}
        venue={event.venue}
        roleTitle={event.roleTitle}
        status="confirmed"
        code={code}
      />
    </AppShell>
  );
}
