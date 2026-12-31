"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface PendingAgency {
  id: string;
  name: string;
  city: string;
  status: "pending" | "verified" | "suspended";
}

export function AdminConsoleClient() {
  const [agencies, setAgencies] = useState<PendingAgency[]>([
    { id: "org-1", name: "Starlight Crew Services", city: "Chennai", status: "pending" },
    { id: "org-2", name: "Kaveri Events & Crew", city: "Chennai", status: "verified" },
  ]);
  const [flags, setFlags] = useState({
    community_ngo: false,
    community_for_cause: false,
    licensed_payments: false,
  });

  function updateStatus(id: string, status: PendingAgency["status"]) {
    setAgencies((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  return (
    <AppShell title="Admin Console" showBottomNav={false}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">6</p>
          <p className="text-[11px] text-[var(--text-ash)]">Agencies</p>
        </Card>
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">4</p>
          <p className="text-[11px] text-[var(--text-ash)]">Active events</p>
        </Card>
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">69%</p>
          <p className="text-[11px] text-[var(--text-ash)]">Fill rate</p>
        </Card>
        <Card variant="paper" className="p-3 text-center">
          <p className="font-display text-xl font-medium">0</p>
          <p className="text-[11px] text-[var(--text-ash)]">Safety open</p>
        </Card>
      </div>

      <Card variant="paper" className="space-y-2.5">
        <p className="font-display text-sm font-medium">Feature Flags (default OFF)</p>
        {(["community_ngo", "community_for_cause", "licensed_payments"] as const).map((key) => (
          <label
            key={key}
            className="flex items-center justify-between rounded-[12px] bg-[var(--surface-canvas)] px-3 py-2 text-xs"
          >
            <span className="font-mono">{key}</span>
            <input
              type="checkbox"
              checked={flags[key]}
              onChange={() => setFlags((prev) => ({ ...prev, [key]: !prev[key] }))}
            />
          </label>
        ))}
      </Card>

      <p className="pt-1 text-xs font-medium text-[var(--text-ash)]">Agency verification queue</p>
      {agencies.map((agency) => (
        <Card key={agency.id} variant="paper" className="space-y-2.5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-sm font-medium">{agency.name}</h2>
              <p className="text-xs text-[var(--text-ash)]">{agency.city}</p>
            </div>
            <Badge tone={agency.status === "verified" ? "mint" : agency.status === "suspended" ? "pink" : "lime"}>
              {agency.status}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button disabled={agency.status === "verified"} onClick={() => updateStatus(agency.id, "verified")}>
              Verify
            </Button>
            <Button variant="secondary" disabled={agency.status === "suspended"} onClick={() => updateStatus(agency.id, "suspended")}>
              Suspend
            </Button>
          </div>
        </Card>
      ))}
    </AppShell>
  );
}
