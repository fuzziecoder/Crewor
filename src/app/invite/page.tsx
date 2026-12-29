"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";

const INVITE_URL = "https://crewor.in/invite?ref=crew";

export default function InviteFriendsPage() {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join me on Crewor",
          text: "Find verified event shifts with zero apply fee.",
          url: INVITE_URL,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(INVITE_URL);
      setCopied(true);
    }
  }

  return (
    <AppShell role="worker" title="Invite friends" subtitle="Share your invite link — no contacts uploaded, no phone numbers shown.">
      <Card variant="paper" className="space-y-4 text-center py-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-volt-soft)] text-xl">
          ↗
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-lg font-medium">Share Crewor</h2>
          <p className="mx-auto max-w-xs text-xs text-[var(--text-ash)]">
            Invite friends via your phone&apos;s share sheet. We never upload your contacts or expose phone numbers.
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-ink)]">
          {INVITE_URL}
        </div>
        <Button fullWidth onClick={handleShare}>
          {copied ? "Invite link copied ✓" : "Share invite link"}
        </Button>
        <Badge tone="neutral" className="mx-auto">Privacy-first invite</Badge>
      </Card>
    </AppShell>
  );
}
