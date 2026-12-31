import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";
import { DEFAULT_FEATURE_FLAGS, isCommunityEnabled } from "@/lib/config/features";

export default function CommunityPage() {
  const enabled = isCommunityEnabled(DEFAULT_FEATURE_FLAGS);

  if (!enabled) {
    return (
      <AppShell title="Community" subtitle="Protected by feature flag.">
        <Card variant="paper" className="space-y-3 py-8 text-center">
          <Badge tone="neutral" className="mx-auto">
            Coming soon
          </Badge>
          <h2 className="font-display text-lg font-medium">
            Community volunteering is currently disabled
          </h2>
          <p className="mx-auto max-w-xs text-xs text-[var(--text-ash)]">
            NGO and For Cause programmes remain separate from paid gigs and open once partner verification and safeguarding reviews are enabled by admins.
          </p>
          <Link
            href="/events"
            className="inline-flex rounded-full bg-[var(--surface-obsidian)] px-5 py-2.5 text-xs font-medium text-white"
          >
            Back to shifts
          </Link>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title="Community" subtitle="Verified NGO & cause-based volunteering." >
      <Card variant="paper">Community partner listings</Card>
    </AppShell>
  );
}
