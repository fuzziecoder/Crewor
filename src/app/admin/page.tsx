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

export default function AdminConsolePage() {
  const [agencies, setAgencies] = useState<PendingAgency[]>([
    { id: "org-1", name: "Starlight Crew Services", city: "Chennai", status: "pending" },
    { id: "org-2", name: "Kaveri Events & Crew", city: "Chennai", status: "verified" },
    { id: "org-3", name: "Metro Promo Staff", city: "Bengaluru", status: "pending" },
  ]);

  function updateStatus(id: string, status: PendingAgency["status"]) {
    setAgencies((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  return (
    <AppShell
      title="Admin verification"
      subtitle="Only verified agencies can publish events (enforced by Postgres trigger)."
      showBottomNav={false}
    >
      {agencies.map((agency) => (
        <Card key={agency.id} variant="paper" className="space-y-2.5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-sm font-medium">{agency.name}</h2>
              <p className="text-xs text-[var(--text-ash)]">{agency.city}</p>
            </div>
            <Badge
              tone={
                agency.status === "verified"
                  ? "mint"
                  : agency.status === "suspended"
                  ? "pink"
                  : "lime"
              }
            >
              {agency.status}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={agency.status === "verified"}
              onClick={() => updateStatus(agency.id, "verified")}
            >
              Verify
            </Button>
            <Button
              variant="secondary"
              disabled={agency.status === "suspended"}
              onClick={() => updateStatus(agency.id, "suspended")}
            >
              Suspend
            </Button>
          </div>
        </Card>
      ))}
    </AppShell>
  );
}
