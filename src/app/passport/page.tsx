"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Card } from "@/components/ui/primitives";

export default function WorkPassportPage() {
  const [visibility, setVisibility] = useState({
    skills: true,
    events: true,
    hours: true,
    certificates: true,
  });

  function toggle(key: keyof typeof visibility) {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <AppShell
      title="Work Passport"
      subtitle="Verified commercial attendance only. No unverified public score."
    >
      <Card variant="paper" className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="font-display text-xl font-medium">5</p>
          <p className="text-[11px] text-[var(--text-ash)]">Events</p>
        </div>
        <div>
          <p className="font-display text-xl font-medium">34h</p>
          <p className="text-[11px] text-[var(--text-ash)]">Verified hrs</p>
        </div>
        <div>
          <p className="font-display text-xl font-medium">2</p>
          <p className="text-[11px] text-[var(--text-ash)]">Certificates</p>
        </div>
      </Card>

      <Card variant="paper" className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-medium">Public visibility controls</p>
          <Badge tone="mint">Private by choice</Badge>
        </div>
        {(["skills", "events", "hours", "certificates"] as const).map((k) => (
          <label
            key={k}
            className="flex items-center justify-between rounded-[12px] bg-[var(--surface-canvas)] px-3 py-2.5 text-xs capitalize"
          >
            <span>Show {k}</span>
            <input type="checkbox" checked={visibility[k]} onChange={() => toggle(k)} />
          </label>
        ))}
      </Card>
    </AppShell>
  );
}
