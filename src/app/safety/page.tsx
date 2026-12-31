import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";

export default function SafetyModePage() {
  return (
    <AppShell title="Safety Mode" subtitle="Emergency contacts, reporting details, and private issue escalation.">
      <Card variant="paper" className="border-red-200 bg-red-50/70 text-xs text-red-950">
        <strong>Important:</strong> In-app safety tools do <strong>not</strong> replace local emergency services. Call <strong>112</strong> (India emergency) immediately in any urgent danger.
      </Card>

      <Card variant="paper" className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-medium">Event safety briefing</p>
          <Badge tone="mint">Active shift</Badge>
        </div>
        <p className="text-[var(--text-ash)]">Supervisor: Karthik R. (assigned team leader)</p>
        <p className="text-[var(--text-ash)]">Reporting gate: Ballroom B Entrance</p>
        <p className="text-[var(--text-ash)]">Transport note: Return cab arranged for late shifts after 11 PM.</p>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/events/evt-wedding-chennai/report"
          className="flex items-center justify-center rounded-full bg-[var(--surface-obsidian)] px-4 py-3 text-xs font-medium text-white"
        >
          Report safety issue
        </Link>
        <Link
          href="/pass"
          className="flex items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-paper)] px-4 py-3 text-xs font-medium"
        >
          Check-in QR Pass
        </Link>
      </div>
    </AppShell>
  );
}
